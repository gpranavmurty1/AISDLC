## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-16T04:42:30Z
**Iteration:** 2
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261209-todo-list-api/construction/u1-walking-skeleton/nfr-requirements/reliability-requirements.md > NFR6.6, NFR6.7 (Check column); src/main.ts; vitest.config.ts coverage.exclude | The Check column names an integration test that sends SIGTERM during a slow save (NFR6.6) and startup tests for a bad PORT and a port in use (NFR6.7). No such test exists: no test file starts src/main.ts or dist/main.js, and src/main.ts is excluded from coverage. Shutdown order, lock release on exit, exit codes and the startup refusals are therefore protected only by the developer's hand check, which code-summary.md discloses. I ran the built service by hand and it behaved as designed: a bad PORT, a corrupt file, a second copy and a port in use each exit 1; the foreign lock is left alone; a SIGKILLed lock is reclaimed; SIGTERM exits 0 and no lock is left behind. Nothing in the suite would catch a regression here. | Add a process-level test, or extend scripts/restart-check.mjs and run it in `npm run verify`, covering at least: a bad PORT, a corrupt data file left unchanged, a second copy refused, and SIGTERM exiting 0 with the lock released. Alternatively, record in nfr-requirements that these checks are manual and let the person accept that. | Resolved (reviewer) |
| R-02 | Minor | aidlc/spaces/default/intents/261209-todo-list-api/construction/u1-walking-skeleton/code-generation/traceability.json > rows NFR6.6, NFR6.7, NFR7.4, AC1.2.4, NFR1.3, NFR1.4, NFR3.1, NFR9.1 | These rows are `OK` but point at an implementation file (src/main.ts, src/web/app.ts, src/web/tsconfig.json) with no automated test. The manual checks the summary lists (page speed, keyboard and screen reader pass, browser check, 200% zoom) are not yet done. NFR3.1 points at app.test.ts, which cannot show a screen-reader pass. NFR2.4 points at lock.ts when lock.test.ts is the real evidence. The table reads as fully covered when it is not. | Point NFR2.4 at src/storage/lock.test.ts. For the rows that depend on a manual check or have no test, make the target say so, or carry them as pending the skeleton checkpoint. | Resolved (reviewer) |
| R-03 | Minor | src/api/api.test.ts > "an 11 KB body is 413" and "a body of exactly 10,240 bytes"; src/api/body.ts MAX_BODY_BYTES | Mutation check: raising the limit to 10,241 leaves all 112 tests green. The tests cover 10,240 (accepted) and 11 KB (refused) but not 10,241. BR2.1 says over 10,240 is refused, so the boundary is untested. | Add a test with a 10,241-byte body, with Content-Length and chunked, expecting 413. | Resolved (reviewer) |
| R-04 | Minor | aidlc/spaces/default/intents/261209-todo-list-api/construction/u1-walking-skeleton/code-generation/unit-test-instructions.md > Test framework setup | It still says page tests use `environmentMatchGlobs`, which Vitest 5 no longer has. The real mechanism is the `@vitest-environment happy-dom` line at the top of each page test. code-summary.md admits the mismatch but the instructions were not corrected. | Replace the sentence with the docblock mechanism. | Resolved (reviewer) |
| R-05 | Minor | package.json > scripts.build; engines.node ">=22"; README.md "You need Node.js 22 or later" | The build script uses `process.getBuiltinModule`, which exists only from Node 22.3. The stated minimum of 22 lets 22.0 to 22.2 fail at the last build step. code-summary.md also says Node 22 was never run. | Set engines and the README to >=22.3, or copy the files without `getBuiltinModule`. Run the workflow on Node 22 once. | Resolved (reviewer) |
| R-06 | Minor | .github/workflows/verify.yml; source-manifest.json | The workflow is claimed in the manifest and exists in the working tree but is not committed, because the token cannot push workflow files. The merge gate (NFR8.1) therefore has no CI run behind it until the file is pushed. This is a known fact, not a defect in the file. | Push the workflow with a token that has the workflow scope, or record that the gate is manual until then. | New |
| R-07 | Minor | scripts/process-check.mjs > stopDuringStuckSave | The check asserts the 5 s grace period within about -100 ms and +2.5 s. A heavily loaded CI runner could make it flaky. It passed here. | Widen the upper bound if CI shows flakes. | New |

> R-01 Reviewer note: scripts/process-check.mjs is in `npm run verify` and passed here: bad PORT, port in use (no lock left), corrupt file left untouched, second copy refused with the first keeping its lock, SIGTERM during a save (save answered 201, waiting change refused, exit 0, no lock or temp file), and a stuck save abandoned after about 5 s. It runs the built dist/main.js, so shutdown order and exit codes are now covered.

> R-02 Reviewer note: NFR2.4 now points at lock.test.ts. NFR6.6, NFR6.7 and NFR7.4 point at process-check.mjs. The five IDs that wait for a manual check (AC1.2.4, NFR1.3, NFR1.4, NFR3.1, NFR9.1) are `Deferred`, which the stage allows, and code-summary.md lists them as skeleton-checkpoint checks.

> R-03 Reviewer note: api.test.ts now sends a 10,241-byte body, with Content-Length and chunked, and expects 413 BODY_TOO_LARGE. The unit run shows 113 tests, one more than before.

> R-04 Reviewer note: unit-test-instructions.md now describes the `// @vitest-environment happy-dom` line, and it adds the process-check command.

> R-05 Reviewer note: engines and README now say Node 22.13 or later, which covers `process.getBuiltinModule`. The workflow uses Node 22 and picks up the latest 22.x. Node 22 itself was still not run here.

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `npm run verify` | PASS on Node v26.13.1: typecheck, lint, coverage run (lines 97.47%, above the 80% floor), perf test, build, restart check, process check (6 ok) | Whole Unit is green, including the new process-level checks. |
| unit test command from unit-test-instructions.md | PASS: 8 files, 113 tests | Matches the instructions. |
| `npx vitest run src/api/perf.test.ts` | PASS: 1 test | NFR1.1 and NFR1.2 are held. |

### Summary

All five prior findings are resolved. The shutdown and startup-refusal behaviour that was previously unprotected is now exercised in `npm run verify` against the built service, and the full run is green. Only two Minor notes remain, so the Unit is ready.
