import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { request, type IncomingHttpHeaders, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { inspect } from "node:util";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import type { Todo } from "../domain/todo.js";
import { TodoDomain } from "../domain/todoDomain.js";
import { FileStore } from "../storage/fileStore.js";
import type { TodoOperations } from "./router.js";
import { createApiServer } from "./server.js";

type Answer = { status: number; headers: IncomingHttpHeaders; body: string };
type Sent = { headers?: Record<string, string>; chunks?: string[] };

const JSON_TYPE = { "Content-Type": "application/json" };
const UNKNOWN_ID = "00000000-0000-4000-8000-000000000000";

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

/** A change as the page sends it, with its body's size declared. */
function change(
  method: string,
  urlPath: string,
  body = "",
  headers: Record<string, string> = JSON_TYPE,
): Promise<Answer> {
  const length = { "Content-Length": String(Buffer.byteLength(body)) };
  return send(method, urlPath, {
    headers: { ...sameOrigin(), ...length, ...headers },
    chunks: [body],
  });
}

const post = (body: string, headers?: Record<string, string>) =>
  change("POST", "/api/todos", body, headers);

const create = (text: unknown) => post(JSON.stringify({ text }));
const complete = (id: string) => change("POST", `/api/todos/${id}/complete`);
const edit = (id: string, text: unknown) =>
  change("PATCH", `/api/todos/${id}`, JSON.stringify({ text }));
const remove = (id: string) => change("DELETE", `/api/todos/${id}`);

async function seed(text: string): Promise<Todo> {
  return JSON.parse((await create(text)).body) as Todo;
}

async function listTodos(): Promise<Todo[]> {
  return (JSON.parse((await send("GET", "/api/todos")).body) as { todos: Todo[] }).todos;
}

async function savedTodos(): Promise<Todo[]> {
  return (JSON.parse(await readFile(dataFile, "utf8")) as { todos: Todo[] }).todos;
}

async function listTexts(): Promise<string[]> {
  return (await listTodos()).map((todo) => todo.text);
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

describe("complete, edit and delete", () => {
  test("complete answers 200 with the done todo, and 200 again", async () => {
    const todo = await seed("Book room");
    const done = { ...todo, done: true };
    for (const answer of [await complete(todo.id), await complete(todo.id)]) {
      expect(answer.status).toBe(200);
      expect(JSON.parse(answer.body)).toEqual(done);
    }
    expect(await listTodos()).toEqual([done]);
    expect(await savedTodos()).toEqual([done]);
  });

  test("edit answers 200 with the trimmed text, and 200 when repeated", async () => {
    const todo = await seed("Book room");
    const edited = { ...todo, text: "Book the big room" };
    for (const answer of [
      await edit(todo.id, "  Book the big room "),
      await edit(todo.id, "Book the big room"),
    ]) {
      expect(answer.status).toBe(200);
      expect(JSON.parse(answer.body)).toEqual(edited);
    }
    expect(await savedTodos()).toEqual([edited]);
  });

  test("delete answers 204 with no body, then 404", async () => {
    const [gone, kept] = [await seed("Gone"), await seed("Kept")];
    const answer = await remove(gone.id);
    expect([answer.status, answer.body]).toEqual([204, ""]);
    expectError(await remove(gone.id), 404, "NOT_FOUND");
    expect(await savedTodos()).toEqual([kept]);
  });

  test("edit refuses bad text, a malformed body, a done todo and an unknown id", async () => {
    const [open, done] = [await seed("Open"), await seed("Done")];
    await complete(done.id);
    expectError(await edit(open.id, "   "), 400, "TEXT_INVALID");
    expectError(await edit(open.id, "a".repeat(201)), 400, "TEXT_INVALID");
    expectError(await edit(open.id, undefined), 400, "BAD_REQUEST");
    expectError(await change("PATCH", `/api/todos/${open.id}`, '{"text":'), 400, "BAD_REQUEST");
    expectError(await edit(done.id, "Changed"), 409, "TODO_DONE");
    expectError(await edit(UNKNOWN_ID, "Changed"), 404, "NOT_FOUND");
    expect(await listTexts()).toEqual(["Open", "Done"]);
  });

  test("20 mixed changes sent together give a list that fits the answers and the file", async () => {
    const seeded: Todo[] = [];
    for (let index = 0; index < 5; index += 1) {
      seeded.push(await seed(`Todo ${index}`));
    }
    const calls = Array.from({ length: 20 }, (_, index) => {
      const todo = seeded[index % seeded.length] as Todo;
      // Todo 0 is never deleted and todo 1 is never completed, so every final state turns up.
      const round = Math.floor(index / seeded.length);
      const kinds = [
        ["edit", "edit", "complete", "edit"],
        ["edit", "edit", "edit", "edit"],
        ["complete", "remove", "edit", "complete"],
        ["edit", "complete", "remove", "remove"],
        ["remove", "edit", "complete", "edit"],
      ] as const;
      const kind = kinds[index % seeded.length]?.[round] ?? "edit";
      return { id: todo.id, kind, text: `Edit ${index}` };
    });
    const results = await Promise.all(
      calls.map(async ({ id, kind, text }) => {
        const { status } = await { complete, edit, remove }[kind](id, text);
        return { id, kind, text, status };
      }),
    );

    const allowed = { complete: [200, 404], edit: [200, 404, 409], remove: [204, 404] };
    for (const { kind, status } of results) {
      expect(allowed[kind]).toContain(status);
    }
    const listed = await listTodos();
    for (const todo of seeded) {
      const accepted = results.filter(({ id, status }) => id === todo.id && status < 300);
      const now = listed.find(({ id }) => id === todo.id);
      const removals = accepted.filter(({ kind }) => kind === "remove").length;
      expect(removals).toBeLessThanOrEqual(1);
      expect(now === undefined).toBe(removals === 1);
      if (now) {
        const texts = accepted.filter(({ kind }) => kind === "edit").map(({ text }) => text);
        expect(texts.length > 0 ? texts : [todo.text]).toContain(now.text);
        expect(now.done).toBe(accepted.some(({ kind }) => kind === "complete"));
      }
    }
    expect(listed.map(({ id }) => id)).toEqual(seeded.slice(0, 2).map(({ id }) => id));
    expect(await new FileStore(dataFile).load()).toEqual(listed);
  });
});

describe("request checks on complete, edit and delete", () => {
  /** One valid call of each endpoint for a todo. */
  const ENDPOINTS: [string, string, string, string][] = [
    ["complete", "POST", "/complete", ""],
    ["edit", "PATCH", "", '{"text":"Changed"}'],
    ["delete", "DELETE", "", ""],
  ];

  test.each([
    ["isn't a UUID", "1"],
    ["is very long", "a".repeat(8000)],
    ["holds an encoded slash", "..%2F..%2Fdata%2Ftodos.json"],
    ["can't be decoded", "%E0%A4%A"],
    ["is empty", ""],
  ])("an id that %s is 404, and the service still works", async (_name, id) => {
    const todo = await seed("Still here");
    for (const [, method, suffix, body] of ENDPOINTS) {
      expectError(await change(method, `/api/todos/${id}${suffix}`, body), 404, "NOT_FOUND");
    }
    expect((await complete(todo.id)).status).toBe(200);
  });

  test("an id is decoded exactly once, after the path is split", async () => {
    const { id } = await seed("Book room");
    expectError(await remove(`${id}%2Fcomplete`), 404, "NOT_FOUND");
    expectError(await complete(id.replace("-", "%252D")), 404, "NOT_FOUND");
    expect((await complete(id.replace("-", "%2D"))).status).toBe(200);
  });

  test("a wrong method is 405 with that address's Allow", async () => {
    const { id } = await seed("Book room");
    const onTodo = await send("GET", `/api/todos/${id}`);
    expectError(onTodo, 405, "BAD_REQUEST");
    expect(onTodo.headers.allow).toBe("PATCH, DELETE");
    const onComplete = await send("GET", `/api/todos/${id}/complete`);
    expectError(onComplete, 405, "BAD_REQUEST");
    expect(onComplete.headers.allow).toBe("POST");
  });

  test.each(ENDPOINTS)(
    "%s from another site, or with no sign of its site, is 403 and changes nothing",
    async (_name, method, suffix, body) => {
      const todo = await seed("Untouched");
      const headers = { ...JSON_TYPE, "Content-Length": String(body.length) };
      const urlPath = `/api/todos/${todo.id}${suffix}`;
      const foreign = { ...headers, Origin: "http://evil.example" };
      const chunks = [body];
      expectError(await send(method, urlPath, { headers: foreign, chunks }), 403, "BAD_REQUEST");
      expectError(await send(method, urlPath, { headers, chunks }), 403, "BAD_REQUEST");
      expect(await listTodos()).toEqual([todo]);
    },
  );

  test.each(ENDPOINTS)(
    "%s with an 11 KB body is 413, declared or streamed, for a known or unknown id",
    async (_name, method, suffix) => {
      const todo = await seed("Untouched");
      const body = JSON.stringify({ text: "a".repeat(11 * 1024) });
      const chunks = [body.slice(0, 6000), body.slice(6000)];
      const headers = { ...sameOrigin(), ...JSON_TYPE, "Transfer-Encoding": "chunked" };
      for (const id of [todo.id, UNKNOWN_ID]) {
        const urlPath = `/api/todos/${id}${suffix}`;
        expectError(await change(method, urlPath, body), 413, "BODY_TOO_LARGE");
        expectError(await send(method, urlPath, { headers, chunks }), 413, "BODY_TOO_LARGE");
      }
      expect(await listTodos()).toEqual([todo]);
    },
  );

  test("a small body on complete and delete is ignored, whatever it holds", async () => {
    const { id } = await seed("Book room");
    const junk = '{"text":';
    expect((await change("POST", `/api/todos/${id}/complete`, junk)).status).toBe(200);
    expect((await change("DELETE", `/api/todos/${id}`, junk)).status).toBe(204);
  });

  test.each(ENDPOINTS)(
    "a failed save of %s is 500, logs the cause with the request's id, and never the text",
    async (_name, method, suffix, body) => {
      const todo = await seed("Private words");
      await rm(path.dirname(dataFile), { recursive: true });
      const urlPath = `/api/todos/${todo.id}${suffix}`;
      const answer = await change(method, urlPath, body);
      expectError(answer, 500, "SAVE_FAILED");
      const requestId = answer.headers["x-request-id"];
      expect(log.error).toHaveBeenCalledExactlyOnceWith({
        requestId,
        operation: "save",
        cause: expect.objectContaining({ code: "ENOENT" }),
      });
      await vi.waitFor(() =>
        expect(log.request).toHaveBeenCalledWith({
          requestId,
          method,
          path: urlPath,
          status: 500,
          durationMs: expect.any(Number),
        }),
      );
      const logged = inspect([log.request.mock.calls, log.error.mock.calls], { depth: null });
      expect(logged).not.toContain("Private words");
      expect(logged).not.toContain("Changed");
      expect(await listTodos()).toEqual([todo]);
    },
  );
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
    for (const urlPath of ["/api", "/api/", "/api/nothing", "/api/todos/1/nothing"]) {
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
    await start({ list, create: vi.fn(), complete: vi.fn(), edit: vi.fn(), remove: vi.fn() });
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
