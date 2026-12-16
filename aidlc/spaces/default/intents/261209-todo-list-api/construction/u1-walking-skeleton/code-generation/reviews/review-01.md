## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-16T04:07:18Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261209-todo-list-api/construction/u1-walking-skeleton/nfr-requirements/reliability-requirements.md > NFR6.6, NFR6.7 (Check column); src/main.ts; vitest.config.ts coverage.exclude | The Check column names an integration test that sends SIGTERM during a slow save (NFR6.6) and startup tests for a bad PORT and a port in use (NFR6.7). No such test exists: no test file starts src/main.ts or dist/main.js, and src/main.ts is excluded from coverage. Shutdown order, lock release on exit, exit codes and the startup refusals are therefore protected only by the developer's hand check, which code-summary.md discloses. I ran the built service by hand and it behaved as designed: a bad PORT, a corrupt file, a second copy and a port in use each exit 1; the foreign lock is left alone; a SIGKILLed lock is reclaimed; SIGTERM exits 0 and no lock is left behind. Nothing in the suite would catch a regression here. | Add a process-level test, or extend scripts/restart-check.mjs and run it in `npm run verify`, covering at least: a bad PORT, a corrupt data file left unchanged, a second copy refused, and SIGTERM exiting 0 with the lock released. Alternatively, record in nfr-requirements that these checks are manual and let the person accept that. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261209-todo-list-api/construction/u1-walking-skeleton/code-generation/traceability.json > rows NFR6.6, NFR6.7, NFR7.4, AC1.2.4, NFR1.3, NFR1.4, NFR3.1, NFR9.1 | These rows are `OK` but point at an implementation file (src/main.ts, src/web/app.ts, src/web/tsconfig.json) with no automated test. The manual checks the summary lists (page speed, keyboard and screen reader pass, browser check, 200% zoom) are not yet done. NFR3.1 points at app.test.ts, which cannot show a screen-reader pass. NFR2.4 points at lock.ts when lock.test.ts is the real evidence. The table reads as fully covered when it is not. | Point NFR2.4 at src/storage/lock.test.ts. For the rows that depend on a manual check or have no test, make the target say so, or carry them as pending the skeleton checkpoint. | New |
| R-03 | Minor | src/api/api.test.ts > "an 11 KB body is 413" and "a body of exactly 10,240 bytes"; src/api/body.ts MAX_BODY_BYTES | Mutation check: raising the limit to 10,241 leaves all 112 tests green. The tests cover 10,240 (accepted) and 11 KB (refused) but not 10,241. BR2.1 says over 10,240 is refused, so the boundary is untested. | Add a test with a 10,241-byte body, with Content-Length and chunked, expecting 413. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261209-todo-list-api/construction/u1-walking-skeleton/code-generation/unit-test-instructions.md > Test framework setup | It still says page tests use `environmentMatchGlobs`, which Vitest 5 no longer has. The real mechanism is the `@vitest-environment happy-dom` line at the top of each page test. code-summary.md admits the mismatch but the instructions were not corrected. | Replace the sentence with the docblock mechanism. | New |
| R-05 | Minor | package.json > scripts.build; engines.node ">=22"; README.md "You need Node.js 22 or later" | The build script uses `process.getBuiltinModule`, which exists only from Node 22.3. The stated minimum of 22 lets 22.0 to 22.2 fail at the last build step. code-summary.md also says Node 22 was never run. | Set engines and the README to >=22.3, or copy the files without `getBuiltinModule`. Run the workflow on Node 22 once. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `npx vitest run` (8 unit and API test files) | PASS: 8 files, 112 tests | Matches code-summary.md. |
| `npx vitest run src/api/perf.test.ts` | PASS: 1 test | Median limit of 200 ms with 200 todos holds. |
| `npm run build && node scripts/restart-check.mjs` | PASS: "a todo added through the API is still listed after a restart" | NFR6.5 holds at the API level. The page is not driven through a browser. |
| `npm run verify` | PASS end to end; line coverage 97.47% against a floor of 80% | The floor holds. src/main.ts and src/web/main.ts are excluded from coverage. |
| Hand probe of the built service | Bad PORT, corrupt file, second copy and port in use each exit 1 and name the cause. A stale lock is reclaimed and logged. SIGTERM exits 0 with no lock left. A SIGTERM during 300 concurrent adds gave one 201 and one saved todo, with none lost. | Behaviour matches the design. It is not covered by any automated test (see the Major finding). |
| Mutation check on 14 changes (copy in scratchpad, project files untouched) | 11 caught, including save before success, path escape, origin always accepted, UTF-16 length, stale-lock handling, shutdown refusal, file mode, queue cap, duplicate ids, timeout reload and `innerHTML`. Two survived: the 10,241 limit (Minor above) and the file `fsync`, which cannot be tested in practice. | The tests do fail when the main behaviour breaks. |

### Summary

U1 is built to the design: C1 and C2 are honoured (additive 403 and 405 only), every BR in the rules maps to working code, and 112 tests plus the performance test, build and restart check pass with 97.5% line coverage. The mutation check shows the tests are meaningful. The one real gap is that the process-level checks named in nfr-requirements for startup refusals and SIGTERM shutdown have no automated test. They behaved correctly in my hand probe. The remaining findings are Minor, so the verdict is READY.
