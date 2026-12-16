import type { IncomingMessage, ServerResponse } from "node:http";
import type { ReportSaveFailure, TodoDomain } from "../domain/todoDomain.js";
import { readTextInput } from "./body.js";
import { errorFor, sendError, sendJson } from "./errors.js";
import { CROSS_SITE_ERROR, isSameOrigin } from "./origin.js";
import { serveStatic } from "./static.js";

/** The part of the domain the API uses. */
export type TodoOperations = Pick<TodoDomain, "list" | "create">;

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

const API_ROUTES: ReadonlyMap<string, Readonly<Record<string, Handler>>> = new Map([
  ["/api/todos", { GET: listTodos, POST: createTodo }],
]);

/** Methods that can't change anything, so they need no origin check. */
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/** BR2.3: route and method first, then origin; each handler then checks size and shape. */
export async function route(context: RequestContext): Promise<void> {
  const { req, res, path, pageRoot } = context;
  if (path !== "/api" && !path.startsWith("/api/")) {
    await serveStatic(req, res, path, pageRoot);
    return;
  }
  const handlers = API_ROUTES.get(path);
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
