# Code Summary — U1 `u1-walking-skeleton`

The walking skeleton runs end to end: the page lists and adds todos, the service saves them to one local JSON file, and they are still listed after a restart. Completing, editing and deleting todos belong to later Units and are not built.

## Files

| Area | Files |
|---|---|
| Domain | `src/domain/todo.ts` (types, text rule, file check), `src/domain/todoDomain.ts` (list, create, change queue, close) |
| Storage | `src/storage/fileStore.ts` (load, atomic save, stray temp files), `src/storage/lock.ts` (one process per data file) |
| HTTP API | `src/api/server.ts`, `router.ts`, `body.ts`, `origin.ts`, `static.ts`, `errors.ts` |
| Page | `src/web/index.html`, `styles.css`, `api.ts`, `app.ts`, `main.ts` |
| Entry point | `src/main.ts`, `src/config.ts`, `src/log.ts` |
| Tests | `*.test.ts` beside the code they test; `scripts/restart-check.mjs`, `scripts/process-check.mjs` (with its helper `scripts/slow-save.mjs`) |
| Setup | `package.json`, `package-lock.json`, `tsconfig.json`, `tsconfig.build.json`, `src/web/tsconfig.json`, `vitest.config.ts`, `eslint.config.js`, `.prettierrc`, `.prettierignore`, four lines added to `.gitignore` |
| Operations | `.github/workflows/verify.yml`, `deploy/todo.service`, `README.md` |

## Key decisions

- **Change queue.** A promise chain plus a set of waiting changes, at most 100. Closing answers waiting changes at once, even when the current save hangs.
- **Save-failure causes.** `create` and `enqueue` take an optional callback, so the API can log the cause with the request id. This adds to contract C2 without changing it.
- **Todo text stays out of the log.** A bad data file is reported without the JSON parser's message, which quotes file content. The query string is dropped from logged paths.
- **Folder flush.** A failure after the rename is ignored, because the new file is already in place.
- **Lock.** It is taken over if its process is no longer running, if it holds no readable process id after a 100 ms retry, or if it holds this process's own id (a reused number).
- **Page messages.** Add errors show under the field and are announced in the polite status region, following `interaction-spec.md`. The alert region is used for load failures only, where `logical-components.md` describes one alert region for all errors.
- **Field while adding.** It is read-only rather than disabled, so it keeps the keyboard focus.

## Test results

`npm run verify` passed on Node 26 before the review, and again after the changes listed under "Changes after the review". The results below are from the latest run.

| Check | Result |
|---|---|
| Type check, ESLint, Prettier | Pass |
| Tests with coverage | 113 passed in 8 files |
| Line coverage | 97.47% (floor 80%) |
| Performance test, 200 todos | Pass; medians of 0.54 ms (list) and 8.94 ms (create) in the developer's separate run before the review, limit 200 ms |
| Build | Pass |
| Restart check | Pass |
| Process check (startup refusals, SIGTERM) | Pass, 6 checks |

`src/main.ts` and `src/web/main.ts` are excluded from coverage, as the plan says.

## Not executed, or checked by hand only

- **Node 22 and the GitHub workflow.** Neither has been run. The workflow runs on a pull request to `main` or a push to `main`.
- **Manual checks for the skeleton checkpoint.** Page speed on the internal network (NFR1.3, NFR1.4, AC1.2.4), the keyboard and screen reader pass (NFR3.1), 200% zoom, and a browser check (NFR9.1). `traceability.json` marks these IDs `Deferred` until they are done.

## Changes after the review

The review (`reviews/review-01.md`) was READY with five findings. The person asked for them to be fixed. These changes have not been reviewed independently.

| Finding | Change |
|---|---|
| R-01 | Added `scripts/process-check.mjs` to `npm run verify`. It covers a bad PORT, a port in use, a corrupt data file, a second copy, and SIGTERM during a slow save and a stuck save. |
| R-02 | `traceability.json` points at the tests that now exist, and marks the five IDs that wait for a manual check as `Deferred`. |
| R-03 | Added a test for a 10,241-byte body, with Content-Length and chunked. |
| R-04 | Corrected the page test setup in `unit-test-instructions.md`. |
| R-05 | The minimum is now Node 22.13 in `package.json` and `README.md`. The build needs 22.3, and ESLint needs 22.13. |

No service code in `src/` changed, only tests.

## Deviations from the plan

- **`vitest.config.ts`** uses one Node configuration, and page tests name `happy-dom` in their first line. The `projects` setting ignores `--exclude`, so the performance test would have run inside the coverage run.
- **Test count.** 114 cases against about 40 planned, mostly from table-driven tests.
- **`deploy/todo.service`** sets `User=todo`, so the service does not run as root by default.

## Known limits

- The origin check compares Origin with Host, as designed, so it does not stop DNS rebinding.
- Two copies started at the same instant over the same stale lock could, in a very small window, both take it.
- When an add fails with a network error other than a timeout, the page does not reload the list. If the service had already saved the todo, trying again would add it twice.
- The text rule and the Todo type are repeated in `src/web/`, because the page is compiled separately.
