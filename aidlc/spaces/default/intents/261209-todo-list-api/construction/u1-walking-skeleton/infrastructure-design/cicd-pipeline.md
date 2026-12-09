# CI/CD Pipeline — U1 `u1-walking-skeleton`

This pipeline enforces the team's merge gate (Testing Posture, Code Style) and NFR8.1 from `construction/u1-walking-skeleton/nfr-requirements/tech-stack-decisions.md`. It uses the `npm run verify` order defined in `construction/u1-walking-skeleton/nfr-design/logical-components.md`. The restart check comes from `construction/u1-walking-skeleton/nfr-design/reliability-design.md`.

## CI: `.github/workflows/verify.yml` [Q1]

Triggers: `pull_request` targeting `main`, and `push` to `main`. One job on `ubuntu-latest` with `timeout-minutes: 10` and `permissions: contents: read`.

1. `actions/checkout` (pinned major version).
2. `actions/setup-node` with `node-version: 22` and `cache: npm`.
3. `npm ci` (lockfile-exact install).
4. `npm run verify`, which runs these in order and stops at the first failure:

| Step | Command | Gate |
|---|---|---|
| Type check | `tsc --noEmit` | Strict TypeScript, no errors |
| Lint | `eslint .` and `prettier --check .` | No lint or format errors (team Code Style) |
| Tests and coverage | `vitest run --coverage` | All pass; lines ≥ 80% (NFR8.1); includes the perf test (NFR1.1, NFR1.2) |
| Build | `tsc -p tsconfig.build.json` and `tsc -p src/web/tsconfig.json` | Builds `dist/` and `dist/web/` |
| Restart check | `node scripts/restart-check.mjs` | Starts the built service on a temp data file and a free port, creates a todo, stops it with SIGTERM, starts it again, and asserts the todo is listed (NFR6.5) |

The perf test is excluded from the coverage run (`vitest run --coverage --exclude src/api/perf.test.ts`) and runs on its own afterwards (`vitest run src/api/perf.test.ts`), so coverage instrumentation doesn't slow it. Its median-of-20 against 200 ms leaves about 20 times headroom on a CI runner. If it fails, the run is investigated rather than re-run blindly. The threshold is never raised to make a run pass.

5. `npm audit --audit-level=high` is advisory: it runs with `continue-on-error: true` and does not block.

The merge rule: the `verify` check is required on `main` through branch protection, which the repository owner sets in GitHub settings. Squash-merge is used, per `team.md`.

## Deployment (manual)

There is no automatic deployment, because there is no hosted target. To update the internal machine:

1. `git pull` on `main`.
2. `npm ci`, then `npm run build`.
3. Restart. In a terminal, Ctrl-C then `npm start`. Under systemd, `systemctl restart todo`. The SIGTERM shutdown lets an in-progress save finish.
4. Smoke check: `curl -fsS http://HOST:PORT/api/todos` returns 200, and the startup log line shows the expected `todoCount`.

## Rollback

`git checkout <previous main commit>`, then `npm ci && npm run build`, then restart. The data file format is version 1 and unchanged by U1 and U2, so rollback needs no data migration. Back up the data file before any update by copying it.

## Secrets

None. CI needs no secrets, and the workflow uses only the default read-only `GITHUB_TOKEN`.
