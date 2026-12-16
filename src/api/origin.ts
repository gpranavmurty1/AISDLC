import type { IncomingHttpHeaders } from "node:http";
import type { ApiError } from "./errors.js";

export const CROSS_SITE_ERROR: ApiError = {
  status: 403,
  code: "BAD_REQUEST",
  message: "Changes must come from the todo page itself",
};

/**
 * There is no sign-in, so this check is what stops another website from changing the list through
 * a teammate's browser. Every change must carry an Origin that matches the request's own Host or,
 * when Origin is absent, `Sec-Fetch-Site: same-origin`.
 */
export function isSameOrigin(headers: IncomingHttpHeaders): boolean {
  if (headers.origin === undefined) {
    return headers["sec-fetch-site"] === "same-origin";
  }
  const originHost = hostOf(headers.origin);
  return originHost !== undefined && originHost === hostOf(`http://${headers.host ?? ""}`);
}

function hostOf(url: string): string | undefined {
  return URL.canParse(url) ? new URL(url).host : undefined;
}
