import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import type { IncomingMessage, ServerResponse } from "node:http";
import path from "node:path";
import { HTML_SECURITY_HEADERS } from "./errors.js";

const CONTENT_TYPES: Readonly<Record<string, string>> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

const NOT_A_FILE_CODES = new Set(["ENOENT", "ENOTDIR", "EISDIR", "ENAMETOOLONG"]);

/** BR2.5: serves the built page's files, and nothing outside `pageRoot`. */
export async function serveStatic(
  req: IncomingMessage,
  res: ServerResponse,
  urlPath: string,
  pageRoot: string,
): Promise<void> {
  if (req.method !== "GET" && req.method !== "HEAD") {
    sendPlain(res, 405, "Method not allowed", { Allow: "GET, HEAD" });
    return;
  }
  const file = resolveInside(path.resolve(pageRoot), urlPath);
  const contentType = file && CONTENT_TYPES[path.extname(file)];
  const content = file && contentType ? await readIfFile(file) : undefined;
  if (!contentType || !content) {
    sendPlain(res, 404, "Not found");
    return;
  }

  const etag = `"${createHash("sha256").update(content).digest("base64url")}"`;
  const headers = {
    "Cache-Control": "no-cache",
    ETag: etag,
    ...(contentType.startsWith("text/html") ? HTML_SECURITY_HEADERS : {}),
  };
  if (req.headers["if-none-match"] === etag) {
    res.writeHead(304, headers).end();
    return;
  }
  res.writeHead(200, {
    ...headers,
    "Content-Type": contentType,
    "Content-Length": content.length,
  });
  res.end(req.method === "HEAD" ? undefined : content);
}

/** The file a URL path names, or undefined if it can't be decoded or is outside the page folder. */
function resolveInside(pageRoot: string, urlPath: string): string | undefined {
  let relative: string;
  try {
    relative = decodeURIComponent(urlPath);
  } catch {
    return undefined;
  }
  if (relative.includes("\0")) {
    return undefined;
  }
  const target = path.resolve(pageRoot, `.${relative === "/" ? "/index.html" : relative}`);
  return target.startsWith(pageRoot + path.sep) ? target : undefined;
}

async function readIfFile(file: string): Promise<Buffer | undefined> {
  try {
    return await readFile(file);
  } catch (error) {
    if (NOT_A_FILE_CODES.has((error as NodeJS.ErrnoException).code ?? "")) {
      return undefined;
    }
    throw error;
  }
}

function sendPlain(
  res: ServerResponse,
  status: number,
  message: string,
  headers: Record<string, string> = {},
): void {
  res.writeHead(status, {
    "Content-Type": "text/plain; charset=utf-8",
    "Content-Length": Buffer.byteLength(message),
    ...headers,
  });
  res.end(message);
}
