import type { IncomingMessage, ServerResponse } from "node:http";
import type { ReportSaveFailure, TodoDomain } from "../domain/todoDomain.js";
import { checkBodySize, readTextInput } from "./body.js";
import { errorFor, sendError, sendJson, sendNoContent } from "./errors.js";
import { CROSS_SITE_ERROR, isSameOrigin } from "./origin.js";
import { serveStatic } from "./static.js";

/** The part of the domain the API uses. */
export type TodoOperations = Pick<TodoDomain, "list" | "create" | "complete" | "edit" | "remove">;

export type RequestContext = {
  req: IncomingMessage;
  res: ServerResponse;
  /** The request path as sent, without the query string. */
  path: string;
  todos: TodoOperations;
  pageRoot: string;
  /** Logs the cause of a failed save with this request's id. */
  reportSaveFailure: ReportSaveFailure;
};

type Handler = (context: RequestContext) => Promise<void> | void;

/** The methods one address supports. */
type Handlers = Readonly<Record<string, Handler>>;

const LIST_PATH = "/api/todos";

/** Methods that can't change anything, so they need no origin check. */
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/** BR2.3: route and method first, then origin; each handler then checks size and shape. */
export async function route(context: RequestContext): Promise<void> {
  const { req, res, path, pageRoot } = context;
  if (path !== "/api" && !path.startsWith("/api/")) {
    await serveStatic(req, res, path, pageRoot);
    return;
  }
  const handlers = findHandlers(path);
  if (!handlers) {
    sendError(res, { status: 404, code: "NOT_FOUND", message: "There is nothing at this address" });
    return;
  }
  const method = req.method ?? "";
  const handler = Object.hasOwn(handlers, method) ? handlers[method] : undefined;
  if (!handler) {
    sendError(res, {
      status: 405,
      code: "BAD_REQUEST",
      message: "This address doesn't support that method",
      headers: { Allow: Object.keys(handlers).join(", ") },
    });
    return;
  }
  if (!SAFE_METHODS.has(method) && !isSameOrigin(req.headers)) {
    sendError(res, CROSS_SITE_ERROR);
    return;
  }
  await handler(context);
}

/**
 * Splits the path before decoding the id, so an encoded slash stays inside the id and can't reach
 * another address (NFR5.10).
 */
function findHandlers(path: string): Handlers | undefined {
  if (path === LIST_PATH) {
    return { GET: listTodos, POST: createTodo };
  }
  if (!path.startsWith(`${LIST_PATH}/`)) {
    return undefined;
  }
  const [rawId = "", ...rest] = path.slice(LIST_PATH.length + 1).split("/");
  const id = decodeId(rawId);
  if (!id) {
    return undefined;
  }
  if (rest.length === 0) {
    return {
      PATCH: (context) => editTodo(context, id),
      DELETE: (context) => deleteTodo(context, id),
    };
  }
  if (rest.length === 1 && rest[0] === "complete") {
    return { POST: (context) => completeTodo(context, id) };
  }
  return undefined;
}

/** Undefined when the id can't be decoded. */
function decodeId(rawId: string): string | undefined {
  try {
    return decodeURIComponent(rawId);
  } catch {
    return undefined;
  }
}

function listTodos({ res, todos }: RequestContext): void {
  sendJson(res, 200, { todos: todos.list() });
}

async function createTodo(context: RequestContext): Promise<void> {
  const { req, res, todos, reportSaveFailure } = context;
  const input = await readTextInput(req);
  if (!input.ok) {
    sendError(res, input.error);
    return;
  }
  const outcome = await todos.create(input.text, reportSaveFailure);
  if (outcome.kind !== "ok") {
    sendError(res, errorFor(outcome));
    return;
  }
  sendJson(res, 201, outcome.todo);
}

async function completeTodo(context: RequestContext, id: string): Promise<void> {
  const { req, res, todos, reportSaveFailure } = context;
  const sizeError = await checkBodySize(req);
  if (sizeError) {
    sendError(res, sizeError);
    return;
  }
  const outcome = await todos.complete(id, reportSaveFailure);
  if (outcome.kind !== "ok") {
    sendError(res, errorFor(outcome));
    return;
  }
  sendJson(res, 200, outcome.todo);
}

async function editTodo(context: RequestContext, id: string): Promise<void> {
  const { req, res, todos, reportSaveFailure } = context;
  const input = await readTextInput(req);
  if (!input.ok) {
    sendError(res, input.error);
    return;
  }
  const outcome = await todos.edit(id, input.text, reportSaveFailure);
  if (outcome.kind !== "ok") {
    sendError(res, errorFor(outcome));
    return;
  }
  sendJson(res, 200, outcome.todo);
}

async function deleteTodo(context: RequestContext, id: string): Promise<void> {
  const { req, res, todos, reportSaveFailure } = context;
  const sizeError = await checkBodySize(req);
  if (sizeError) {
    sendError(res, sizeError);
    return;
  }
  const outcome = await todos.remove(id, reportSaveFailure);
  if (outcome.kind !== "ok") {
    sendError(res, errorFor(outcome));
    return;
  }
  sendNoContent(res);
}
