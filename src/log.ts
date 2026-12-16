export type LogLevel = "info" | "error";
export type LogEvent = "startup" | "request" | "error" | "shutdown";

export type StartupFields = { host: string; port: number; dataFile: string; todoCount: number };
export type RequestFields = {
  requestId: string;
  method: string;
  path: string;
  status: number;
  durationMs: number;
};
export type ErrorFields = { requestId?: string; operation: string; cause: unknown };

/** The only fields that ever reach the log. Todo text and request bodies are not among them. */
const ALLOWED_FIELDS = [
  "requestId",
  "host",
  "port",
  "dataFile",
  "todoCount",
  "hint",
  "method",
  "path",
  "status",
  "durationMs",
  "operation",
  "cause",
  "signal",
] as const;

type LogFields = Partial<Record<(typeof ALLOWED_FIELDS)[number], unknown>>;

const LOOPBACK_HOSTS = new Set(["127.0.0.1", "localhost", "::1"]);
const SHARE_HINT = "set HOST=0.0.0.0 to share on the network";

/** Writes one JSON line to standard output. */
export function log(level: LogLevel, event: LogEvent, fields: LogFields): void {
  const line: Record<string, unknown> = { time: new Date().toISOString(), level, event };
  for (const name of ALLOWED_FIELDS) {
    if (fields[name] !== undefined) {
      line[name] = name === "cause" ? describeCause(fields.cause) : fields[name];
    }
  }
  process.stdout.write(`${JSON.stringify(line)}\n`);
}

export function logStartup(fields: StartupFields): void {
  const hint = LOOPBACK_HOSTS.has(fields.host) ? SHARE_HINT : undefined;
  log("info", "startup", { ...fields, hint });
}

export function logRequest(fields: RequestFields): void {
  log(fields.status >= 500 ? "error" : "info", "request", fields);
}

export function logError(fields: ErrorFields): void {
  log("error", "error", fields);
}

export function logShutdown(signal: string): void {
  log("info", "shutdown", { signal });
}

/** Keeps the message and code only: no stack trace, and no other property an error may carry. */
function describeCause(cause: unknown): { message: string; code?: string } {
  if (!(cause instanceof Error)) {
    return { message: String(cause) };
  }
  const code = (cause as NodeJS.ErrnoException).code;
  return { message: cause.message, ...(typeof code === "string" ? { code } : {}) };
}
