# Observability Requirements — U1 `u1-walking-skeleton`

Derived from NFR7 in `inception/requirements-analysis/requirements.md` and the logging rule BR5.2 in `construction/u1-walking-skeleton/functional-design/rules.md`. The startup and shutdown steps come from `construction/u1-walking-skeleton/functional-design/functional-spec.md`.

All logs are one JSON object per line on standard output [Q3]. Every line has `time` (ISO 8601 UTC), `level` (`info` or `error`) and `event`.

| ID | Event | Fields | Level |
|---|---|---|---|
| NFR7.1 | `startup` | `host`, `port`, `dataFile` (absolute path), `todoCount`, and `hint` when HOST is 127.0.0.1 | info |
| NFR7.2 | `request`, written once per answered request | `method`, `path`, `status`, `durationMs` | info, or error for 5xx |
| NFR7.3 | `error` (save failure, startup failure, unexpected exception) | `cause` (message and code), `operation` | error |
| NFR7.4 | `shutdown` | `signal` | info |
| NFR7.5 | Privacy | Todo text and request bodies are never logged | — |

## Health and metrics

- The health check is `GET /api/todos` answering 200, as `team.md`'s deployment check describes. No separate health endpoint is added.
- Error rate comes from counting `request` lines with `status` 500 or above. There is no metrics system, because the service runs locally (`team.md` Deployment). No alerts and no SLOs.
