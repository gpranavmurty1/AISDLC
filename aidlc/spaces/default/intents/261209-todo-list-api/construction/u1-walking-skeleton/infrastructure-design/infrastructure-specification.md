# Infrastructure Specification — U1 `u1-walking-skeleton`

This specification turns the NFR design in `construction/u1-walking-skeleton/nfr-design/` (performance-design.md, security-design.md, scalability-design.md, reliability-design.md, observability-design.md, logical-components.md) into a deployment. It follows the team's Deployment practice (local or one internal machine, npm scripts, no cloud) and the building blocks in `inception/domain-design/components.md`. Contracts are unchanged; see `inception/contract-design/contract-summary.md` and `construction/u1-walking-skeleton/functional-design/functional-spec.md`.

## Deployment

| Facet | Choice | Rationale |
|---|---|---|
| Compute model | One Node.js 22 process started with `npm start` (`node dist/main.js`) on a developer laptop or one internal machine [Q2] | Team Deployment practice; NFR2.4 single process |
| Process supervision | None by default. The repo ships an optional `deploy/todo.service` systemd unit, explained in the README: `WorkingDirectory=` set to the checkout, `ExecStart=/usr/bin/env node dist/main.js`, `Environment=HOST=0.0.0.0`, `Restart=on-failure`, `KillSignal=SIGTERM`, `TimeoutStopSec=10` [Q2] | Keeps the default simple; the 10 s stop timeout covers the 5 s save grace (NFR6.6) |
| Networking | Listens on `HOST:PORT`, default `127.0.0.1:3000`. Setting `HOST=0.0.0.0` exposes it on the internal network. Plain HTTP, no TLS, no proxy | NFR4.1, NFR4.2; internal network only, accepted risk NFR4.3 |
| Storage | Local disk: `TODO_DATA_FILE` (default `./data/todos.json`) plus `.lock` and temp files in the same folder. Files are mode `0600`, and the folder is created on start | NFR6.2, NFR2.4, NFR5.7 |
| Environments | One: wherever it runs. No staging or production split until a hosted target is named (`team.md`) | Team Deployment practice |
| Infrastructure as code | None: no cloud resources. The only "infrastructure" files are the npm scripts, the GitHub Actions workflow and the optional systemd unit, all in the repo | No cloud target |
| Sizing | Under 100 MB of memory, negligible CPU, under 1 MB of disk at 1,000 todos | NFR2.2; performance-design.md |

## Infrastructure Services

| Service | Role | Configuration | Notes |
|---|---|---|---|
| Local filesystem | Database (JSON file) | Same-folder temp file, fsync, rename, folder fsync | No external database (project rule) |
| Node `node:http` server | Load balancer and ingress (none separate) | `headersTimeout` 10 s, `requestTimeout` 30 s | security-design.md |
| GitHub Actions | CI runner | `ubuntu-latest`, Node.js 22 | cicd-pipeline.md [Q1] |

Shared infrastructure: U1 and U2 share the same process, data file and lock. U1 owns all three, and U2 adds code to the same process only.

| Shared Resource | Owner Unit | Consumer Units | Access Boundary |
|---|---|---|---|
| Data file and its folder | u1-walking-skeleton | u2-change-todos | Only through TodoDomain's change queue (C2) |
| HTTP server and port | u1-walking-skeleton | u2-change-todos | U2 adds routes under `/api/todos/{id}` |

## Cost

- $0. The only paid resource is GitHub Actions minutes, which fit in the free tier for a small private repository: one run of about 2 minutes per push.
