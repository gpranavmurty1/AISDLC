import { mkdtemp, rm } from "node:fs/promises";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createApiServer } from "./api/server.js";
import { TodoDomain } from "./domain/todoDomain.js";
import { log, logError, logRequest, logShutdown, logStartup } from "./log.js";
import { FileStore } from "./storage/fileStore.js";

let written: string[];

beforeEach(() => {
  written = [];
  vi.spyOn(process.stdout, "write").mockImplementation((chunk) => {
    written.push(String(chunk));
    return true;
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

const lines = () => written.map((line) => JSON.parse(line) as Record<string, unknown>);

const startup = { port: 3000, dataFile: "/srv/todos.json", todoCount: 2 };
const request = { requestId: "0a1b2c3d", method: "GET", path: "/", durationMs: 1.5 };

test("writes one JSON object per line with time, level and event first", () => {
  logShutdown("SIGTERM");
  logRequest({ ...request, status: 200 });
  expect(written).toHaveLength(2);
  expect(written.every((line) => line.indexOf("\n") === line.length - 1)).toBe(true);
  expect(Object.keys(lines()[0] ?? {})).toEqual(["time", "level", "event", "signal"]);
  expect(lines()[0]).toMatchObject({ level: "info", event: "shutdown", signal: "SIGTERM" });
  expect(new Date(String(lines()[0]?.["time"])).toISOString()).toBe(lines()[0]?.["time"]);
  expect(lines()[1]).toMatchObject({ level: "info", event: "request", ...request, status: 200 });
});

test("the startup line says how to share the service only when it is on loopback", () => {
  logStartup({ host: "127.0.0.1", ...startup });
  logStartup({ host: "0.0.0.0", ...startup });
  expect(lines()[0]).toMatchObject({
    event: "startup",
    host: "127.0.0.1",
    ...startup,
    hint: "set HOST=0.0.0.0 to share on the network",
  });
  expect(lines()[1]).not.toHaveProperty("hint");
});

test("a request answered with 5xx is an error line", () => {
  logRequest({ ...request, status: 500 });
  logRequest({ ...request, status: 404 });
  expect(lines().map((line) => line["level"])).toEqual(["error", "info"]);
});

test("a cause keeps its message and code only", () => {
  const cause = Object.assign(new Error("disk full"), { code: "ENOSPC", text: "private" });
  logError({ operation: "save", cause });
  logError({ operation: "save", cause: "busy" });
  expect(lines().map((line) => line["cause"])).toEqual([
    { message: "disk full", code: "ENOSPC" },
    { message: "busy" },
  ]);
});

test("a field that isn't on the allow-list is dropped", () => {
  const fields = { operation: "save", text: "private", body: "private" };
  log("error", "error", fields);
  expect(written.join("")).not.toContain("private");
});

test("creating a todo, saved or not, never logs its text", async () => {
  const folder = await mkdtemp(path.join(tmpdir(), "todo-log-"));
  const domain = await TodoDomain.open(new FileStore(path.join(folder, "todos.json")));
  const server = createApiServer({
    todos: domain,
    pageRoot: folder,
    log: { request: logRequest, error: logError },
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const create = () =>
    fetch(`${origin}/api/todos`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: origin },
      body: JSON.stringify({ text: "surprise party" }),
    });

  expect((await create()).status).toBe(201);
  await rm(folder, { recursive: true });
  expect((await create()).status).toBe(500);
  await vi.waitFor(() => expect(lines()).toHaveLength(3));
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));

  expect(lines().map((line) => line["event"])).toEqual(["request", "error", "request"]);
  expect(written.join("")).not.toContain("surprise party");
});
