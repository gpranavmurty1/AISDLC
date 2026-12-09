# Observability Design — U1 `u1-walking-skeleton`

This design meets NFR7.1–NFR7.5 from `construction/u1-walking-skeleton/nfr-requirements/observability-requirements.md`. It covers the startup, request and shutdown steps in `construction/u1-walking-skeleton/functional-design/functional-spec.md`.

## Logger

A small `log(level, event, fields)` writes `JSON.stringify({ time, level, event, ...fields })` plus a newline to stdout. It has no dependency [Q3 of NFR Requirements].

| Event | Fields | Requirement |
|---|---|---|
| `startup` | host, port, dataFile, todoCount, hint (when loopback) | NFR7.1 |
| `request` | requestId, method, path, status, durationMs | NFR7.2 |
| `error` | requestId (when in a request), operation, cause { message, code } | NFR7.3 |
| `shutdown` | signal | NFR7.4 |

Recoverable oddities (a stale lock reclaimed, a stray temp file removed) are logged as `error` events with `operation: "startup"` and a cause, so only the two NFR7 levels and fields are used.

## Correlation

`requestId` is an addition to NFR7.2's field list, chosen in this stage's Q2. It is a random id, not personal data, so NFR7.5 still holds.

- On arrival, each request gets `requestId = randomUUID().slice(0, 8)`. It is set as the `X-Request-Id` response header and passed explicitly to HttpApi handlers and to queue callbacks for error logging [Q2]. There is no tracing system; the id is the correlation.
- `durationMs` is measured from arrival to `res.on('finish')`, using `performance.now()`.

## Privacy

- Logged fields come from an allow-list. Todo text, request bodies and headers other than method and path are never logged (NFR7.5). A unit test asserts that a create with known text does not produce that text in the log output.

## Health, metrics and alerting

- Health is `GET /api/todos` returning 200. The error rate is the count of `request` lines with status 500 or above, found with `grep` or `jq`. There are no dashboards, alerts or SLOs for a locally run service.
