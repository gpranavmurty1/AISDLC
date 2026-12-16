import { randomUUID } from "node:crypto";
import * as fsPromises from "node:fs/promises";
import { mkdir, mkdtemp, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import type { Todo } from "../domain/todo.js";
import { FileStore, StartupError, removeStrayTempFiles } from "./fileStore.js";

vi.mock("node:fs/promises", async (importOriginal) => {
  const actual = await importOriginal<typeof fsPromises>();
  return { ...actual, rename: vi.fn(actual.rename) };
});

let folder: string;
let dataFile: string;
let store: FileStore;

beforeEach(async () => {
  folder = await mkdtemp(path.join(tmpdir(), "todo-store-"));
  dataFile = path.join(folder, "todos.json");
  store = new FileStore(dataFile);
});

afterEach(async () => {
  await rm(folder, { recursive: true, force: true });
});

function todo(text: string, done = false): Todo {
  return { id: randomUUID(), text, done, createdAt: new Date().toISOString() };
}

describe("load", () => {
  test("gives an empty list when there is no file, and doesn't create one", async () => {
    expect(await store.load()).toEqual([]);
    expect(await readdir(folder)).toEqual([]);
  });

  test("gives the stored todos in order, with their done state", async () => {
    const todos = [todo("First"), todo("Second", true)];
    await writeFile(dataFile, JSON.stringify({ version: 1, todos }));
    expect(await store.load()).toEqual(todos);
  });

  test("refuses a file that isn't JSON, names it, quotes none of it and leaves it untouched", async () => {
    const content = "secret plans {not json";
    await writeFile(dataFile, content);
    const error = await store.load().catch((reason: unknown) => reason);
    expect(error).toBeInstanceOf(StartupError);
    expect((error as Error).message).toContain(dataFile);
    expect((error as Error).message).not.toContain("secret");
    expect(await readFile(dataFile, "utf8")).toBe(content);
  });

  test("refuses JSON that isn't a todo list and leaves it untouched", async () => {
    const content = JSON.stringify({ version: 1, todos: [{ id: "1", text: "x" }] });
    await writeFile(dataFile, content);
    await expect(store.load()).rejects.toThrow(/not a valid version 1 todo list/);
    expect(await readFile(dataFile, "utf8")).toBe(content);
  });

  test("refuses a path that can't be read as a file", async () => {
    await mkdir(dataFile);
    await expect(store.load()).rejects.toThrow(StartupError);
  });
});

describe("save", () => {
  test("saves 1,000 todos that load back the same, readable by the owner only", async () => {
    const todos = Array.from({ length: 1000 }, (_, index) => todo(`Todo ${index} 😀`));
    await store.save(todos);
    expect(await new FileStore(dataFile).load()).toEqual(todos);
    expect((await stat(dataFile)).mode & 0o777).toBe(0o600);
    expect(await readdir(folder)).toEqual(["todos.json"]);
  });

  test("a failure before the rename keeps the old file and leaves no temp file", async () => {
    const before = [todo("Kept")];
    await store.save(before);
    vi.mocked(fsPromises.rename).mockRejectedValueOnce(new Error("disk trouble"));
    await expect(store.save([...before, todo("Lost")])).rejects.toThrow("disk trouble");
    expect(await store.load()).toEqual(before);
    expect(await readdir(folder)).toEqual(["todos.json"]);
  });

  test("reports a rename the file system refuses and leaves no temp file", async () => {
    await mkdir(dataFile);
    await expect(store.save([todo("Lost")])).rejects.toThrow();
    expect(await readdir(folder)).toEqual(["todos.json"]);
  });
});

test("removes stray temp files and nothing else", async () => {
  const stray = "todos.json.tmp-0123456789abcdef";
  const others = ["other.json.tmp-0123456789abcdef", "todos.json", "todos.json.backup"];
  for (const name of [stray, ...others]) {
    await writeFile(path.join(folder, name), "x");
  }
  expect(await removeStrayTempFiles(dataFile)).toEqual([stray]);
  expect((await readdir(folder)).sort()).toEqual(others);
});
