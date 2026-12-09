## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-09T15:23:30Z
**Iteration:** 2
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261209-todo-list-api/construction/u1-walking-skeleton/nfr-design/security-design.md > Accepted risk and secrets, third bullet (CSRF) | The design says no CSRF token is needed because mutating calls require `Content-Type: application/json`. Contract C1 defines `POST /api/todos/{id}/complete` with no request body (and DELETE has none either). Those calls carry no JSON content type, so a plain cross-site HTML form post to the service (reachable on the internal network when HOST=0.0.0.0, or via DNS rebinding on loopback) can complete a todo. The Body reader row only enforces the content type where a body exists, so the stated defence does not cover U2's bodiless mutations. | Replace the claim with a rule that covers every mutating method: for example, reject mutating requests whose `Origin` header is present and differs from the request `Host`, and/or require a custom header such as `X-Requested-With` that the page sends. Say where in the layer table it is enforced and add it to the API test list. Or state explicitly that bodiless mutations are an accepted cross-site risk. | Resolved (reviewer) |
| R-02 | Major | aidlc/spaces/default/intents/261209-todo-list-api/construction/u1-walking-skeleton/nfr-design/security-design.md > Static handler row and path-check snippet | The handler calls `decodeURIComponent(urlPath)`, which throws `URIError` on a malformed escape such as `GET /%`. Only `JSON.parse` is described as guarded, and the design names no top-level request-handler catch. A synchronous throw in a `node:http` request listener is an uncaught exception that ends the process, so one unauthenticated request can stop the service. That is the exact threat NFR5 targets (malformed input crashing the service). NUL bytes in the decoded path (fs throws) and query-string stripping are also unspecified. Separately, the snippet maps `/` to the page folder itself, which fails the `startsWith(pageRoot + sep)` check, so the root page returns 404 unless an index mapping exists, and none is described. | Add a catch-all around request handling that logs an `error` event and answers 500 INTERNAL, never exiting the process. Specify: strip the query string, treat decode failure or a NUL byte as 404, and map `/` to `index.html` before the containment check. Add API tests for `/%`, `/%00` and `/`. | Resolved (reviewer) |
| R-03 | Major | aidlc/spaces/default/intents/261209-todo-list-api/construction/u1-walking-skeleton/nfr-design/traceability.json > upstream_ids and coverage | The traceability omits NFR7.1–NFR7.5, although observability-design.md claims to meet them. It also omits NFR3.1, NFR8.1 and NFR9.1, which the NFR requirements traceability carries as U1 inherited requirements. NFR3.1 (accessibility) is only named in passing in logical-components.md, and NFR8.1 and NFR9.1 have no design target at all. The whole observability design is therefore untraced, and three inherited requirements have no recorded design home. | Add coverage rows for NFR7.1–NFR7.5 pointing to observability-design.md. Add rows for NFR3.1, NFR8.1 and NFR9.1, each pointing to a concrete design location or marked as carried unchanged with a reason. | Resolved (reviewer) |
| R-04 | Minor | aidlc/spaces/default/intents/261209-todo-list-api/construction/u1-walking-skeleton/nfr-design/scalability-design.md > Single writer, with reliability-design.md > Startup states | The startup order is never stated. The lock file is created with `wx` beside the data file, but the folder is only created in the missing-file branch of loading, and W1 has no lock step. With the default `./data/todos.json` on a fresh checkout, lock creation fails because the folder does not exist. It is also unstated that a refused start must not remove the other process's lock, and that the lock is released if loading fails. | Write the startup order: parse config, create the folder, take the lock, load the file (and delete stray temp files), listen. State the lock release on every exit path except "another copy running". | Resolved (reviewer) |
| R-05 | Minor | aidlc/spaces/default/intents/261209-todo-list-api/construction/u1-walking-skeleton/nfr-design/security-design.md > Body reader row | The row requires `Content-Type: application/json`, but does not say whether `application/json; charset=utf-8` is accepted, which `fetch` clients commonly send. It also does not say how the 413 path stops reading: it should drain or close the connection, and a streamed overrun needs the connection ended. | State that the media type is matched ignoring parameters, and that a 413 sends `Connection: close` and destroys the request stream. | Resolved (reviewer) |
| R-06 | Minor | aidlc/spaces/default/intents/261209-todo-list-api/construction/u1-walking-skeleton/nfr-design/observability-design.md > Logger table | The logger table adds a `warning` event and a `pendingDropped` field on `shutdown`. NFR7 allows only `info` and `error` levels and a shutdown field of `signal` only. | Align the requirement and the design: either add the `warning` level and `pendingDropped` to the NFR requirements, or remove them from the design. | Resolved (reviewer) |
| R-07 | Minor | aidlc/spaces/default/intents/261209-todo-list-api/construction/u1-walking-skeleton/nfr-design/scalability-design.md > Single writer row | The row says a reclaimed stale lock logs "a warning", but observability-design.md allows only info and error levels, and logs such oddities as `error` events with `operation: "startup"`. The `request` event also carries a `requestId` that the requirement lists no field for. | Reword the lock row to say the reclaim is logged as an `error` event with `operation: "startup"`. Optionally add `requestId` to NFR7.2 in the requirements. | New |

> R-01 Reviewer note: security-design.md now requires a matching Origin (or Sec-Fetch-Site same-origin) on every POST, PATCH and DELETE, including body-less ones, with a 403 answer and a named API test. Residual: the 403 reuses code BAD_REQUEST, which is a loose fit, but it is stated and additive to C1.

> R-02 Reviewer note: Top-level try/catch with 500 INTERNAL, an uncaughtException last resort, query stripping, decode and NUL failure answering 404, and `/` mapped to index.html are specified, with tests for `/`, `/%`, `/%00` and a throwing handler.

> R-03 Reviewer note: traceability.json now covers NFR7.1-NFR7.5, NFR3.1, NFR8.1 and NFR9.1 with concrete targets in observability-design.md and logical-components.md.

> R-04 Reviewer note: reliability-design.md has an explicit startup order (config, folder, lock, load, listen, log) and lock release on every failure after taking the lock, except when another live copy holds it.

> R-05 Reviewer note: The body reader matches the media type ignoring parameters, and 413 sends `Connection: close` and discards the stream.

> R-06 Reviewer note: observability-design.md no longer has a warning level or pendingDropped, and logs oddities as error events. Residual wording in the new findings below.

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| None listed for this stage | Not run | Cross-references were checked by hand against nfr-requirements and the design files. |

### Summary

All six prior findings are fixed: cross-site mutation defence, crash safety for malformed URLs, traceability, startup order, body-reader details and log levels now have concrete mechanisms and tests. Only one wording-level Minor remains, so a developer can build from this design.
