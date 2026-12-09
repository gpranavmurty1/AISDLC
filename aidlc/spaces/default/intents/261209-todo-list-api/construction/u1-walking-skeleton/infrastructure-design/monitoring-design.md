# Monitoring Design — U1 `u1-walking-skeleton`

This design implements `construction/u1-walking-skeleton/nfr-design/observability-design.md` on the local deployment described in infrastructure-specification.md. Logs are JSON lines on stdout, with no monitoring platform.

## Metrics & KPIs

| Metric | Source | Threshold | Why it matters |
|---|---|---|---|
| Server errors | Count of `request` lines with `status` ≥ 500 (`jq 'select(.event=="request" and .status>=500)'`) | Any is worth a look | Failed saves mean someone's change was refused (NFR6.3) |
| Slow requests | `request` lines with `durationMs` above 200 | Investigate if frequent | NFR1.1, NFR1.2 budget |
| Startup failures | `error` lines with `operation: "startup"` followed by the process exiting (no `startup` info line after them) | Any | Bad data file or port in use (NFR6.4, NFR6.7). A stale-lock reclaim also logs an `error` but is followed by a normal `startup` line, so it is not counted |
| Other errors | `error` lines outside startup (NFR7.3) | Any is worth a look | Unexpected exceptions caught by the top-level handler |
| Shutdowns | `shutdown` lines with `signal` (NFR7.4) | — | Shows whether a stop was asked for or a crash happened (no shutdown line before the next startup) |

## Alerts

| Alert | Condition | Severity | Routes to |
|---|---|---|---|
| None | — | — | The team checks the terminal or `journalctl -u todo` when something looks wrong. No alerting for a local service (`team.md` Deployment). |

## SLIs / SLOs

| SLI | SLO target | Measurement window |
|---|---|---|
| None formally tracked | The speed targets are enforced as tests instead (NFR1.1, NFR1.2 in `npm run verify`) | Per merge |

## Logs & Tracing

- Logs go to stdout. In a terminal they're on screen; under the optional systemd unit they go to the journal (`journalctl -u todo -o cat | jq`). Nothing is shipped elsewhere.
- Tracing is by `requestId` only, also returned as `X-Request-Id` so a person can quote it.
- Health check: `curl -fsS http://HOST:PORT/api/todos`. This is a GET, so the Origin check doesn't apply. No dashboard.
