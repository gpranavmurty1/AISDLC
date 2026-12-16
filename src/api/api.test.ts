import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { request, type IncomingHttpHeaders, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { TodoDomain } from "../domain/todoDomain.js";
import { FileStore } from "../storage/fileStore.js";
import type { TodoOperations } from "./router.js";
import { createApiServer } from "./server.js";

type Answer = { status: number; headers: IncomingHttpHeaders; body: string };
type Sent = { headers?: Record<string, string>; chunks?: string[] };

const JSON_TYPE = { "Content-Type": "application/json" };

let folder: string;
let dataFile: string;
let pageRoot: string;
let server: Server;
let port: number;
const log = { request: vi.fn(), error: vi.fn() };

beforeEach(async () => {
  vi.clearAllMocks();
  folder = await mkdtemp(path.join(tmpdir(), "todo-api-"));
  pageRoot = path.join(folder, "web");
  await mkdir(pageRoot);
  await writeFile(path.join(pageRoot, "index.html"), "<!doctype html><h1>Team Todos</h1>");
  await writeFile(path.join(pageRoot, "notes.txt"), "not a page file");
  // Outside the page folder; the .js one has a servable type, so only the folder check stops it.
  await writeFile(path.join(folder, "package.json"), "{}");
  await writeFile(path.join(folder, "outside.js"), "outside");
  await mkdir(path.join(folder, "data"));
  dataFile = path.join(folder, "data", "todos.json");
  await start(await TodoDomain.open(new FileStore(dataFile)));
});

afterEach(async () => {
  await stop();
  await rm(folder, { recursive: true, force: true });
});

async function start(todos: TodoOperations): Promise<void> {
  server = createApiServer({ todos, pageRoot, log });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  port = (server.address() as AddressInfo).port;
}

async function stop(): Promise<void> {
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
}

/** Sends a path exactly as written; `fetch` would tidy up ".." before sending it. */
function send(method: string, urlPath: string, { headers, chunks }: Sent = {}): Promise<Answer> {
  return new Promise((resolve, reject) => {
    const options = { host: "127.0.0.1", port, method, path: urlPath, headers, agent: false };
    const req = request(options, (res) => {
      let body = "";
      res.setEncoding("utf8");
      res.on("data", (chunk: string) => (body += chunk));
      res.on("end", () => resolve({ status: res.statusCode ?? 0, headers: res.headers, body }));
    });
    req.on("error", reject);
    for (const chunk of chunks ?? []) {
      req.write(chunk);
    }
    req.end();
  });
}

const sameOrigin = () => ({ Origin: `http://127.0.0.1:${port}` });

function post(body: string, headers: Record<string, string> = JSON_TYPE): Promise<Answer> {
  const length = { "Content-Length": String(Buffer.byteLength(body)) };
  return send("POST", "/api/todos", {
    headers: { ...sameOrigin(), ...length, ...headers },
    chunks: [body],
  });
}

const create = (text: unknown) => post(JSON.stringify({ text }));

async function listTexts(): Promise<string[]> {
  const { todos } = JSON.parse((await send("GET", "/api/todos")).body) as {
    todos: { text: string }[];
  };
  return todos.map((todo) => todo.text);
}

function expectError(answer: Answer, status: number, code: string): void {
  expect(answer.status).toBe(status);
  expect(answer.headers["content-type"]).toBe("application/json; charset=utf-8");
  expect(JSON.parse(answer.body)).toEqual({ error: { code, message: expect.any(String) } });
}

describe("list and create", () => {
  test("an empty list is 200 with []", async () => {
    const answer = await send("GET", "/api/todos");
    expect(answer.status).toBe(200);
    expect(JSON.parse(answer.body)).toEqual({ todos: [] });
  });

  test("a created todo is answered with 201, listed, and on disk", async () => {
    const answer = await create("  Book room 😀 ");
    expect(answer.status).toBe(201);
    const todo: unknown = JSON.parse(answer.body);
    expect(todo).toEqual({
      id: expect.any(String),
      text: "Book room 😀",
      done: false,
      createdAt: expect.any(String),
    });
    expect(JSON.parse((await send("GET", "/api/todos")).body)).toEqual({ todos: [todo] });
    expect(JSON.parse(await readFile(dataFile, "utf8"))).toEqual({ version: 1, todos: [todo] });
  });

  test("text that is empty or too long is TEXT_INVALID and not stored", async () => {
    expectError(await create("   "), 400, "TEXT_INVALID");
    expectError(await create("a".repeat(201)), 400, "TEXT_INVALID");
    expect(await listTexts()).toEqual([]);
  });

  test("a media type with parameters is accepted", async () => {
    const type = { "Content-Type": "Application/JSON; charset=utf-8" };
    expect((await post('{"text":"Hi"}', type)).status).toBe(201);
  });
});

describe("body checks", () => {
  test("an 11 KB body is 413 and closes, with Content-Length or chunked", async () => {
    const body = JSON.stringify({ text: "a".repeat(11 * 1024) });
    const chunks = [body.slice(0, 6000), body.slice(6000)];
    const headers = { ...sameOrigin(), ...JSON_TYPE, "Transfer-Encoding": "chunked" };
    for (const answer of [
      await post(body),
      await send("POST", "/api/todos", { headers, chunks }),
    ]) {
      expectError(answer, 413, "BODY_TOO_LARGE");
      expect(answer.headers.connection).toBe("close");
    }
    expect(await listTexts()).toEqual([]);
  });

  test("a body of exactly 10,240 bytes is read and goes to the text rule", async () => {
    const body = JSON.stringify({ text: "a".repeat(10_240 - '{"text":""}'.length) });
    expect(Buffer.byteLength(body)).toBe(10_240);
    expectError(await post(body), 400, "TEXT_INVALID");
  });

  test("a body of 10,241 bytes is 413, with Content-Length or chunked", async () => {
    const body = JSON.stringify({ text: "a".repeat(10_241 - '{"text":""}'.length) });
    expect(Buffer.byteLength(body)).toBe(10_241);
    const headers = { ...sameOrigin(), ...JSON_TYPE, "Transfer-Encoding": "chunked" };
    expectError(await post(body), 413, "BODY_TOO_LARGE");
    expectError(
      await send("POST", "/api/todos", { headers, chunks: [body] }),
      413,
      "BODY_TOO_LARGE",
    );
  });

  test.each([
    ["malformed JSON", '{"text":'],
    ["no body", ""],
    ["missing text", "{}"],
    ["text that isn't a string", '{"text":5}'],
    ["a list", '["text"]'],
    ["null", "null"],
  ])("%s is 400 BAD_REQUEST", async (_name, body) => {
    expectError(await post(body), 400, "BAD_REQUEST");
  });

  test("a body that isn't sent as JSON is 400", async () => {
    expectError(await post('{"text":"Hi"}', { "Content-Type": "text/plain" }), 400, "BAD_REQUEST");
  });
});

describe("routes and origin", () => {
  test("unknown API paths are 404 in the error shape", async () => {
    for (const urlPath of ["/api", "/api/", "/api/nothing", "/api/todos/1"]) {
      expectError(await send("GET", urlPath), 404, "NOT_FOUND");
    }
  });

  test("a wrong method is 405 with Allow", async () => {
    const answer = await send("DELETE", "/api/todos", { headers: sameOrigin() });
    expectError(answer, 405, "BAD_REQUEST");
    expect(answer.headers.allow).toBe("GET, POST");
  });

  test.each([
    ["another site's Origin", { Origin: "http://evil.example" }],
    ["an opaque Origin", { Origin: "null" }],
    ["no Origin and no Sec-Fetch-Site", {}],
    ["a cross-site Sec-Fetch-Site", { "Sec-Fetch-Site": "cross-site" }],
  ])("a POST with %s is 403, with or without a body", async (_name, headers) => {
    expectError(await send("POST", "/api/todos", { headers }), 403, "BAD_REQUEST");
    const withBody = { headers: { ...headers, ...JSON_TYPE }, chunks: ['{"text":"Hi"}'] };
    expectError(await send("POST", "/api/todos", withBody), 403, "BAD_REQUEST");
    expect(await listTexts()).toEqual([]);
  });

  test("a POST without Origin is accepted when the browser says same-origin", async () => {
    const headers = { "Sec-Fetch-Site": "same-origin", ...JSON_TYPE };
    const answer = await send("POST", "/api/todos", { headers, chunks: ['{"text":"Hi"}'] });
    expect(answer.status).toBe(201);
  });
});

describe("page files", () => {
  test("/ serves the page with its security headers, whatever the query", async () => {
    const answer = await send("GET", "/?from=mail");
    expect(answer.status).toBe(200);
    expect(answer.body).toContain("Team Todos");
    expect(answer.headers).toMatchObject({
      "content-type": "text/html; charset=utf-8",
      "content-security-policy": "default-src 'self'",
      "referrer-policy": "no-referrer",
      "x-content-type-options": "nosniff",
      "cache-control": "no-cache",
    });
  });

  test("an unchanged page is 304, and HEAD sends no body", async () => {
    const etag = (await send("GET", "/")).headers.etag ?? "";
    expect((await send("GET", "/", { headers: { "If-None-Match": etag } })).status).toBe(304);
    const head = await send("HEAD", "/");
    expect([head.status, head.body]).toEqual([200, ""]);
  });

  test.each([
    "/%",
    "/%00",
    "/../package.json",
    "/%2e%2e/package.json",
    "/../outside.js",
    "/%2e%2e/outside.js",
    "/..%2foutside.js",
    "/missing.js",
    "/notes.txt",
    "//",
  ])("%s is 404", async (urlPath) => {
    const answer = await send("GET", urlPath);
    expect(answer.status).toBe(404);
    expect(answer.headers["content-type"]).toBe("text/plain; charset=utf-8");
  });

  test("changing a page file is 405", async () => {
    const answer = await send("POST", "/", { headers: sameOrigin() });
    expect([answer.status, answer.headers.allow]).toEqual([405, "GET, HEAD"]);
  });
});

describe("failures and logging", () => {
  test("a failed save is 500 SAVE_FAILED with the cause logged and no path leaked", async () => {
    await rm(path.dirname(dataFile), { recursive: true });
    const answer = await create("Lost");
    expectError(answer, 500, "SAVE_FAILED");
    expect(answer.body).not.toContain(folder);
    expect(answer.body).not.toContain("ENOENT");
    expect(log.error).toHaveBeenCalledExactlyOnceWith({
      requestId: answer.headers["x-request-id"],
      operation: "save",
      cause: expect.objectContaining({ code: "ENOENT" }),
    });
    expect(await listTexts()).toEqual([]);
  });

  test("a handler that throws is 500 INTERNAL and the service stays up", async () => {
    await stop();
    const list = vi.fn<TodoOperations["list"]>().mockImplementationOnce(() => {
      throw new Error("secret detail");
    });
    list.mockReturnValue([]);
    await start({ list, create: vi.fn() });
    const answer = await send("GET", "/api/todos");
    expectError(answer, 500, "INTERNAL");
    expect(answer.body).not.toContain("secret detail");
    expect(log.error).toHaveBeenCalledOnce();
    expect((await send("GET", "/api/todos")).status).toBe(200);
  });

  test("each request is logged once, without its query, and its id is in the answer", async () => {
    const answer = await send("GET", "/api/todos?q=private");
    await vi.waitFor(() => expect(log.request).toHaveBeenCalledOnce());
    expect(log.request).toHaveBeenCalledWith({
      requestId: answer.headers["x-request-id"],
      method: "GET",
      path: "/api/todos",
      status: 200,
      durationMs: expect.any(Number),
    });
    expect(answer.headers["x-request-id"]).toMatch(/^[0-9a-f]{8}$/);
  });

  test("the server has the designed timeouts", () => {
    expect([server.headersTimeout, server.requestTimeout]).toEqual([10_000, 30_000]);
  });
});
