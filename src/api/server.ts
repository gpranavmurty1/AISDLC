import { randomUUID } from "node:crypto";
import {
  createServer,
  type IncomingMessage,
  type RequestListener,
  type Server,
  type ServerResponse,
} from "node:http";
import { INTERNAL_ERROR, sendError, setCommonHeaders } from "./errors.js";
import { route, type TodoOperations } from "./router.js";

const HEADERS_TIMEOUT_MS = 10_000;
const REQUEST_TIMEOUT_MS = 30_000;

/** The log calls the API makes (NFR7.2, NFR7.3). */
export type ApiLog = {
  request(fields: {
    requestId: string;
    method: string;
    path: string;
    status: number;
    durationMs: number;
  }): void;
  error(fields: { requestId: string; operation: string; cause: unknown }): void;
};

export type ApiOptions = {
  todos: TodoOperations;
  /** The folder holding the built page. */
  pageRoot: string;
  log: ApiLog;
};

/** The service's HTTP server, not yet listening. */
export function createApiServer(options: ApiOptions): Server {
  return createServer(
    { headersTimeout: HEADERS_TIMEOUT_MS, requestTimeout: REQUEST_TIMEOUT_MS },
    requestListener(options),
  );
}

function requestListener({ todos, pageRoot, log }: ApiOptions): RequestListener {
  return (req: IncomingMessage, res: ServerResponse) => {
    const arrivedAt = performance.now();
    const requestId = randomUUID().slice(0, 8);
    const method = req.method ?? "";
    // Kept as sent: a URL parser would resolve ".." before the static handler can refuse it. The
    // query string is dropped from the log too, because it could hold anything.
    const path = (req.url ?? "/").split("?", 1)[0] ?? "/";

    setCommonHeaders(res, requestId);
    res.on("finish", () => {
      const durationMs = Math.round((performance.now() - arrivedAt) * 10) / 10;
      log.request({ requestId, method, path, status: res.statusCode, durationMs });
    });

    const reportSaveFailure = (cause: unknown) => {
      log.error({ requestId, operation: "save", cause });
    };
    route({ req, res, path, todos, pageRoot, reportSaveFailure }).catch((cause: unknown) => {
      log.error({ requestId, operation: "request", cause });
      if (res.headersSent) {
        res.destroy();
      } else {
        sendError(res, INTERNAL_ERROR);
      }
    });
  };
}
