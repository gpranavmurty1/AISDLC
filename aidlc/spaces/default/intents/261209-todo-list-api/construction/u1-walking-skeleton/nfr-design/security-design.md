# Security Design — U1 `u1-walking-skeleton`

This design meets NFR4.1–NFR4.3 and NFR5.1–NFR5.8 from `construction/u1-walking-skeleton/nfr-requirements/security-requirements.md`. It applies the rules BR1.1 and BR2.1–BR2.5 described in `construction/u1-walking-skeleton/functional-design/functional-spec.md`, and the error shape of contract C1 in `inception/contract-design/contract-summary.md`.

## Defence layers, in request order

| Layer | Design | Requirement |
|---|---|---|
| Server | `node:http` server with `headersTimeout` 10 s, `requestTimeout` 30 s and `maxHeaderSize` at the default 16 KB. It binds to `HOST` (default 127.0.0.1). | NFR5.1, NFR4.1, NFR4.2 |
| Router | `/api/*` routes are matched first. Anything else under `/api` answers 404 NOT_FOUND, and a wrong method answers 405 with an `Allow` header. Non-`/api` GET and HEAD requests go to the static handler. | NFR5.5 |
| Body reader | It refuses at once when `Content-Length` exceeds 10,240. Otherwise it streams chunks and counts bytes. As soon as the count passes 10,240 it stops buffering, answers 413 with `Connection: close`, and discards the rest of the stream. It requires `Content-Type: application/json` (parameters such as `charset=utf-8` are allowed), then parses with `JSON.parse` inside try/catch and returns 400 BAD_REQUEST on any failure. | NFR5.1, NFR5.2 |
| Shape check | The body must be a plain object whose `text` is a string; anything else is 400 BAD_REQUEST. | NFR5.2 |
| Domain | TodoDomain alone applies the text rule (trim, 1–200 code points) and returns `textInvalid`. | NFR5.3 |
| Static handler | Decode the path, normalise it, and resolve it against the absolute page folder. Refuse with 404 unless the resolved path starts with that folder plus the path separator. It never follows into `/api`, and serves only known file types (`.html`, `.js`, `.css`, `.svg`, `.ico`). | NFR5.5 |
| Response | Every response carries `X-Content-Type-Options: nosniff` and the correct `Content-Type`. HTML adds `Content-Security-Policy: default-src 'self'` and `Referrer-Policy: no-referrer`. Errors carry only `{error:{code,message}}`, and causes go to the log. | NFR5.6, NFR5.8 |
| Page | Text is set with `textContent` only. There is no `innerHTML`, no inline script or style, and no third-party assets. | NFR5.4, NFR5.8 |

## Accepted risk and secrets

- There is no authentication or authorisation (NFR4.3). Anyone on the network who reaches the service can change any todo, and the README states this. The loopback default limits accidental exposure.
- No secrets exist: configuration is host, port and file path only (NFR5.7). Data is stored unencrypted on the local disk, protected by the machine's file permissions. The data file and lock are created with mode `0600`.
- Cross-site requests: no token is used. Instead, every mutating request (POST, PATCH and DELETE, with or without a body, including U2's body-less complete and delete) must carry an `Origin` header that matches the request's own `Host`. When `Origin` is absent, it must carry `Sec-Fetch-Site: same-origin`. Otherwise the request is refused with 403 and code BAD_REQUEST, added to C1 additively. Requests with a body also need `Content-Type: application/json` (the media type is matched ignoring parameters, so `application/json; charset=utf-8` is accepted). Tools such as curl that send neither header are refused, and the README shows `-H "Origin: http://<host>:<port>"` for scripted use.
- Crash safety: the request listener wraps every handler in try/catch. An unexpected error logs `error` with the request id and answers 500 with `{error:{code:"INTERNAL",message:"Something went wrong"}}`, adding the INTERNAL code to C1 additively. A `process.on('uncaughtException')` handler logs the error and exits 1 as a last resort. The lock is removed and the data file is never touched.
- Static paths: the query string is stripped first, and `/` maps to `index.html`. A path that fails `decodeURIComponent`, or that contains a NUL byte, answers 404. The API tests cover `/`, `/%`, `/%00`, `/../package.json` and its encoded form, a cross-site POST without a body, and a request whose handler throws, which must return 500 while the process stays up.

```ts
// Static path check (illustrative)
let rel: string;
try { rel = decodeURIComponent(urlPath); } catch { return notFound(); }
if (rel.includes("\0")) return notFound();
if (rel === "/") rel = "/index.html";
const target = path.resolve(pageRoot, "." + rel);
if (!target.startsWith(pageRoot + path.sep)) return notFound();
```
