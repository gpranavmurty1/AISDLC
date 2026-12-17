import type { IncomingMessage } from "node:http";
import { badRequest, type ApiError } from "./errors.js";

export const MAX_BODY_BYTES = 10_240;

export type TextInput = { ok: true; text: string } | { ok: false; error: ApiError };

type RawBody = { ok: true; bytes: Buffer } | { ok: false; error: ApiError };

const TOO_LARGE: ApiError = {
  status: 413,
  code: "BODY_TOO_LARGE",
  message: "The request is too large: 10 KB at most",
  headers: { Connection: "close" },
};

/** BR2.1 then BR2.2: size first, then shape. The text rule itself belongs to the domain. */
export async function readTextInput(req: IncomingMessage): Promise<TextInput> {
  const body = await readBody(req);
  if (!body.ok) {
    return body;
  }
  if (!isJsonMediaType(req.headers["content-type"])) {
    return { ok: false, error: badRequest("Content-Type must be application/json") };
  }
  const value = parseJson(body.bytes);
  if (typeof value !== "object" || value === null || !("text" in value)) {
    return { ok: false, error: badRequest('Send a JSON object with a "text" field') };
  }
  if (typeof value.text !== "string") {
    return { ok: false, error: badRequest('"text" must be a string') };
  }
  return { ok: true, text: value.text };
}

/**
 * BR8.2: complete and delete need no body. One that is sent is ignored, unless it is over the size
 * limit. Gives the error to answer with, if any.
 */
export async function checkBodySize(req: IncomingMessage): Promise<ApiError | undefined> {
  const body = await readBody(req);
  return body.ok ? undefined : body.error;
}

function readBody(req: IncomingMessage): Promise<RawBody> {
  if (Number(req.headers["content-length"] ?? 0) > MAX_BODY_BYTES) {
    req.resume();
    return Promise.resolve({ ok: false, error: TOO_LARGE });
  }
  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    let size = 0;
    const onData = (chunk: Buffer) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        // Stop keeping the bytes, but let the rest drain so the client can read the answer.
        req.off("data", onData);
        chunks.length = 0;
        req.resume();
        resolve({ ok: false, error: TOO_LARGE });
        return;
      }
      chunks.push(chunk);
    };
    req.on("data", onData);
    req.once("end", () => resolve({ ok: true, bytes: Buffer.concat(chunks) }));
    // The client went away part way through, so this answer is unlikely to be read.
    req.once("error", () => {
      resolve({ ok: false, error: badRequest("The request body was cut short") });
    });
  });
}

function isJsonMediaType(contentType: string | undefined): boolean {
  return contentType?.split(";")[0]?.trim().toLowerCase() === "application/json";
}

/** Undefined when the bytes aren't valid UTF-8 JSON. */
function parseJson(bytes: Buffer): unknown {
  try {
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch {
    return undefined;
  }
}
