# Observability Design — U2 `u2-change-todos`

This design meets NFR7.6–NFR7.8 from `construction/u2-change-todos/nfr-requirements/observability-requirements.md`, for the endpoints in `construction/u2-change-todos/functional-design/functional-spec.md`. U1's logger needs no change.

| Concern | Design | Requirement |
|---|---|---|
| Request lines | U1's server logs every answered request with its path as sent, so the todo's id is in the line already. The path is the only place the id appears. | NFR7.6 |
| Failed saves | The router passes U1's `reportSaveFailure` callback to complete, edit and delete, as it does for create. The `error` line carries the `requestId`, `operation: "save"` and the cause; the `request` line with the same id says which change it was. | NFR7.7 |
| Privacy | Only U1's allow-listed fields can reach the log, and no U2 code passes todo text to it. Outcomes and errors made by the domain never include the text. | NFR7.8 |

An id can be anything a caller sends. It is logged as a JSON string, so it can't break a log line or fake another one.

Refusals (400, 403, 404, 409, 413) are logged as ordinary `info` request lines, as in U1. There are no new metrics, alerts, traces or dashboards.
