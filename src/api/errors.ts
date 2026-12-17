import type { ServerResponse } from "node:http";
import type { Outcome } from "../domain/todo.js";

export type ErrorCode =
  | "TEXT_INVALID"
  | "BAD_REQUEST"
  | "NOT_FOUND"
  | "TODO_DONE"
  | "BODY_TOO_LARGE"
  | "SAVE_FAILED"
  | "INTERNAL";

/** An error answer in contract C1's shape. Messages are safe to show; causes go to the log only. */
export type ApiError = {
  status: number;
  code: ErrorCode;
  message: string;
  headers?: Record<string, string>;
};

export const INTERNAL_ERROR: ApiError = {
  status: 500,
  code: "INTERNAL",
  message: "Something went wrong",
};

export function badRequest(message: string): ApiError {
  return { status: 400, code: "BAD_REQUEST", message };
}

/** Maps every outcome except success to its C1 status and code. */
export function errorFor(outcome: Exclude<Outcome, { kind: "ok" }>): ApiError {
  switch (outcome.kind) {
    case "textInvalid":
      return { status: 400, code: "TEXT_INVALID", message: outcome.message };
    case "notFound":
      return { status: 404, code: "NOT_FOUND", message: "This todo no longer exists" };
    case "todoDone":
      return { status: 409, code: "TODO_DONE", message: "Completed todos can't be edited" };
    case "saveFailed":
      return { status: 500, code: "SAVE_FAILED", message: "Couldn't save. Please try again." };
  }
}

/** Headers every answer carries, whatever handles the request. */
export function setCommonHeaders(res: ServerResponse, requestId: string): void {
  res.setHeader("X-Request-Id", requestId);
  res.setHeader("X-Content-Type-Options", "nosniff");
}

/** Headers for HTML answers. The page has no inline script or style, so no exceptions are needed. */
export const HTML_SECURITY_HEADERS: Readonly<Record<string, string>> = {
  "Content-Security-Policy": "default-src 'self'",
  "Referrer-Policy": "no-referrer",
};

export function sendJson(
  res: ServerResponse,
  status: number,
  body: unknown,
  headers: Record<string, string> = {},
): void {
  const content = Buffer.from(JSON.stringify(body));
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": content.length,
    ...headers,
  });
  res.end(content);
}

/** A success with nothing to say: 204 and no body. */
export function sendNoContent(res: ServerResponse): void {
  res.writeHead(204).end();
}

export function sendError(res: ServerResponse, error: ApiError): void {
  const { code, message } = error;
  sendJson(res, error.status, { error: { code, message } }, error.headers);
}
