import { spawnSync } from "node:child_process";
import { mkdtemp, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, test } from "vitest";
import { acquireLock, lockPathFor, releaseLock } from "./lock.js";

let folder: string;
let dataFile: string;
let lockFile: string;

beforeEach(async () => {
  folder = await mkdtemp(path.join(tmpdir(), "todo-lock-"));
  dataFile = path.join(folder, "todos.json");
  lockFile = lockPathFor(dataFile);
});

afterEach(async () => {
  await rm(folder, { recursive: true, force: true });
});

/** The pid of a process that has already ended. */
function deadPid(): number {
  return spawnSync(process.execPath, ["--version"]).pid;
}

test("acquires with this process's pid, owner-only, and releases", async () => {
  expect(await acquireLock(dataFile)).toEqual({ reclaimed: false });
  expect((await readFile(lockFile, "utf8")).trim()).toBe(String(process.pid));
  expect((await stat(lockFile)).mode & 0o777).toBe(0o600);
  releaseLock(dataFile);
  expect(await readdir(folder)).toEqual([]);
});

test("refuses while another live process holds the lock, and leaves that lock alone", async () => {
  await writeFile(lockFile, `${process.ppid}\n`);
  await expect(acquireLock(dataFile)).rejects.toThrow(`Another copy is using ${dataFile}`);
  releaseLock(dataFile);
  expect((await readFile(lockFile, "utf8")).trim()).toBe(String(process.ppid));
});

test("reclaims a lock whose process has ended", async () => {
  await writeFile(lockFile, `${deadPid()}\n`);
  expect(await acquireLock(dataFile)).toEqual({ reclaimed: true });
  expect((await readFile(lockFile, "utf8")).trim()).toBe(String(process.pid));
});

test("reclaims a lock that has no readable pid", async () => {
  await writeFile(lockFile, "");
  expect(await acquireLock(dataFile)).toEqual({ reclaimed: true });
});

test("releasing when there is no lock does nothing", () => {
  expect(() => releaseLock(dataFile)).not.toThrow();
});

test("a missing folder is reported, not treated as a held lock", async () => {
  await expect(acquireLock(path.join(folder, "missing", "todos.json"))).rejects.toThrow(/ENOENT/);
});
