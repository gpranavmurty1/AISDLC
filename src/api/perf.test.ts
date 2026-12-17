import { randomUUID } from "node:crypto";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, expect, test } from "vitest";
import type { Todo } from "../domain/todo.js";
import { TodoDomain } from "../domain/todoDomain.js";
import { FileStore } from "../storage/fileStore.js";
import { createApiServer } from "./server.js";

const SEEDED_TODOS = 200;
const TIMED_CALLS = 20;
const MEDIAN_LIMIT_MS = 200;

let folder: string;
let server: Server;
let origin: string;
/** The seeded todos that aren't done and haven't been changed yet. */
let openIds: string[];

beforeAll(async () => {
  folder = await mkdtemp(path.join(tmpdir(), "todo-perf-"));
  const dataFile = path.join(folder, "todos.json");
  const todos = Array.from({ length: SEEDED_TODOS }, (_, index): Todo => ({
    id: randomUUID(),
    text: `${index} `.padEnd(200, "x"),
    done: index % 2 === 0,
    createdAt: new Date().toISOString(),
  }));
  openIds = todos.filter((todo) => !todo.done).map((todo) => todo.id);
  await writeFile(dataFile, JSON.stringify({ version: 1, todos }));
  server = createApiServer({
    todos: await TodoDomain.open(new FileStore(dataFile)),
    pageRoot: folder,
    log: { request: () => {}, error: () => {} },
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(async () => {
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
  await rm(folder, { recursive: true, force: true });
});

async function list(): Promise<void> {
  const response = await fetch(`${origin}/api/todos`);
  const body = (await response.json()) as { todos: Todo[] };
  expect(response.status).toBe(200);
  expect(body.todos.length).toBeGreaterThanOrEqual(SEEDED_TODOS);
}

/** Each change takes a todo that no other call has touched, so every call really saves. */
function nextOpenId(): string {
  const id = openIds.shift();
  if (!id) {
    throw new Error("No todos left to change");
  }
  return id;
}

async function complete(): Promise<void> {
  const response = await fetch(`${origin}/api/todos/${nextOpenId()}/complete`, {
    method: "POST",
    headers: { Origin: origin },
  });
  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({ done: true });
}

async function edit(): Promise<void> {
  const text = "z".repeat(200);
  const response = await fetch(`${origin}/api/todos/${nextOpenId()}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Origin: origin },
    body: JSON.stringify({ text }),
  });
  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({ text });
}

async function remove(): Promise<void> {
  const response = await fetch(`${origin}/api/todos/${nextOpenId()}`, {
    method: "DELETE",
    headers: { Origin: origin },
  });
  expect(response.status).toBe(204);
}

async function create(): Promise<void> {
  const response = await fetch(`${origin}/api/todos`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: origin },
    body: JSON.stringify({ text: "y".repeat(200) }),
  });
  await response.json();
  expect(response.status).toBe(201);
}

async function medianMs(call: () => Promise<void>): Promise<number> {
  const times: number[] = [];
  for (let index = 0; index < TIMED_CALLS; index += 1) {
    const start = performance.now();
    await call();
    times.push(performance.now() - start);
  }
  times.sort((a, b) => a - b);
  const middle = TIMED_CALLS / 2;
  return ((times[middle - 1] ?? NaN) + (times[middle] ?? NaN)) / 2;
}

// One test, because the order matters: the creates leave 221 todos, so the deletes never take the
// list below 200.
test("with 200 todos stored, the median of each call takes at most 200 ms", async () => {
  await list();
  await create();
  const medians: Record<string, number> = {
    list: await medianMs(list),
    create: await medianMs(create),
  };
  for (const [name, call] of Object.entries({ complete, edit, delete: remove })) {
    await call();
    medians[name] = await medianMs(call);
  }
  await list();
  const shown = Object.entries(medians).map(([name, ms]) => `${name} ${ms.toFixed(2)} ms`);
  console.log(`medians: ${shown.join(", ")}`);
  for (const [name, ms] of Object.entries(medians)) {
    expect(ms, name).toBeLessThanOrEqual(MEDIAN_LIMIT_MS);
  }
});
