# Build and Test Summary

**U1 and U2 build and work together, and every command passed.** Of 57 targets, 51 are Met, 6 are Unverified and none are Not Met. Nothing points to a fault in the code.

## What is still Unverified

| Check | Targets | Who can do it |
|---|---|---|
| The page shows the list and each change within 1 second from another machine on the internal network | NFR1.3, NFR1.4, NFR1.6, AC1.2.4 | The team now, or the later Performance Validation step |
| Every action with a screen reader | NFR3.2 | The team. No later step covers it |
| The page in Chrome, Edge, Firefox and Safari | NFR9.2 | The team. No later step covers it |

The steps are in `integration-test-instructions.md`, under "Checks in a real browser".

## Test types

| Type | Where it ran | Result |
|---|---|---|
| Unit | Node | Pass |
| Integration: API, rules and file | Node, with a real server and file | Pass |
| Integration: page | `happy-dom`, a simulated browser | Pass |
| Speed of the service | Node | Pass |
| Restart, startup and shutdown | The built service | Pass |
| Page speed, keyboard and 200% zoom | Chromium 156, a real browser, on the same machine | Pass |

There are no separate performance or security instruction files, because the Standard test level doesn't call for them. Those checks are part of the tests above.

## Coverage expectations

The floor is 80% of lines for the whole project, and neither Unit has a floor of its own. The result is 97.76%.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| NFR1.1 | U1 `nfr-requirements/performance-requirements.md` | List 200 todos within 200 ms | 0.44 ms median | `src/api/perf.test.ts` | build-and-test | Met |
| NFR1.2 | U1 `nfr-requirements/performance-requirements.md` | Create within 200 ms with 200 todos | 8.17 ms median | `src/api/perf.test.ts` | build-and-test | Met |
| NFR1.3 | U1 `nfr-requirements/performance-requirements.md` | Page shows 200 todos within 1 s on the internal network | 12.8 ms at most on one machine; network not tried | `test-results.md`, real browser | performance-validation | Unverified |
| NFR1.4 | U1 `nfr-requirements/performance-requirements.md` | A new todo shows within 1 s | 12.2 ms at most on one machine; network not tried | `test-results.md`, real browser | performance-validation | Unverified |
| NFR1.5 | U2 `nfr-requirements/performance-requirements.md` | Complete, edit and delete within 200 ms each | 8.05, 10.48 and 10.76 ms medians | `src/api/perf.test.ts` | build-and-test | Met |
| NFR1.6 | U2 `nfr-requirements/performance-requirements.md` | A change shows within 1 s on the internal network | 15.7 ms at most on one machine; network not tried | `test-results.md`, real browser | performance-validation | Unverified |
| NFR2.1 | U1 `nfr-requirements/performance-requirements.md` | 200 todos on one page, no paging | All 200 shown | `src/web/app.test.ts` (`happy-dom`); `test-results.md`, real browser | build-and-test | Met |
| NFR2.2 | U1 `nfr-requirements/scalability-requirements.md` | 1,000 todos, file under 400 KB | Saved and loaded back; 308 KB with 200 plain letters each, calculated separately. Text full of emoji or accents takes more | `src/storage/fileStore.test.ts` | build-and-test | Met |
| NFR2.3 | U1 `nfr-requirements/scalability-requirements.md` | 20 people at once | 20 creates together, each stored once | `src/domain/todoDomain.test.ts` | build-and-test | Met |
| NFR2.4 | U1 `nfr-requirements/scalability-requirements.md` | One process per data file, documented | Second copy refused; in the README | `src/storage/lock.test.ts`; `scripts/process-check.mjs` | build-and-test | Met |
| NFR2.5 | U2 `nfr-requirements/performance-requirements.md` | Controls on all 200 rows | All present | `src/web/app.test.ts` (`happy-dom`) | build-and-test | Met |
| NFR2.6 | U2 `nfr-requirements/scalability-requirements.md` | 20 mixed changes agree with the list and file | They agree | `src/api/api.test.ts` | build-and-test | Met |
| NFR3.1 | U1 `nfr-requirements/tech-stack-decisions.md` | Keyboard-only add, labels, announcements, done state in words | All passed | `src/web/app.test.ts` (`happy-dom`); `test-results.md`, real browser | build-and-test | Met |
| NFR3.2 | U2 `nfr-requirements/tech-stack-decisions.md` | Every action by keyboard and screen reader | Keyboard passed; no screen reader pass | `src/web/app.test.ts` (`happy-dom`); `test-results.md`, real browser | None scheduled | Unverified |
| NFR3.3 | U2 `nfr-requirements/tech-stack-decisions.md` | Focus is never lost | Right place in each case tested | `src/web/app.test.ts` (`happy-dom`); `test-results.md`, real browser | build-and-test | Met |
| NFR4.1 | U1 `nfr-requirements/security-requirements.md` | Three settings with defaults | As documented | `src/config.test.ts`; README | build-and-test | Met |
| NFR4.2 | U1 `nfr-requirements/security-requirements.md` | Local by default; log says how to share | As required | `src/log.test.ts` | build-and-test | Met |
| NFR4.3 | U1 `nfr-requirements/security-requirements.md` | No sign-in, recorded as a risk | In the README | README | build-and-test | Met |
| NFR4.4 | U2 `nfr-requirements/security-requirements.md` | Open changes and no undo, recorded | In the README | README | build-and-test | Met |
| NFR5.1 | U1 `nfr-requirements/security-requirements.md` | Over 10 KB refused; 10 s and 30 s timeouts | 413 both ways; timeouts set | `src/api/api.test.ts` | build-and-test | Met |
| NFR5.2 | U1 `nfr-requirements/security-requirements.md` | Malformed requests get 400 | 400 | `src/api/api.test.ts` | build-and-test | Met |
| NFR5.3 | U1 `nfr-requirements/security-requirements.md` | The service enforces the text rule | Enforced | `src/domain/todoDomain.test.ts`; `src/api/api.test.ts` | build-and-test | Met |
| NFR5.4 | U1 `nfr-requirements/security-requirements.md` | Todo text is never markup | Shown as text | `src/web/app.test.ts` (`happy-dom`) | build-and-test | Met |
| NFR5.5 | U1 `nfr-requirements/security-requirements.md` | No files outside the page folder | 404 | `src/api/api.test.ts` | build-and-test | Met |
| NFR5.6 | U1 `nfr-requirements/security-requirements.md` | No stack traces or paths in errors | None | `src/api/api.test.ts` | build-and-test | Met |
| NFR5.7 | U1 `nfr-requirements/security-requirements.md` | No secrets | None found in a search | Search of `src/` and `scripts/` | build-and-test | Met |
| NFR5.8 | U1 `nfr-requirements/security-requirements.md` | Security headers | Present | `src/api/api.test.ts` | build-and-test | Met |
| NFR5.9 | U2 `nfr-requirements/security-requirements.md` | Changes from other sites get 403 | 403, nothing changed | `src/api/api.test.ts` | build-and-test | Met |
| NFR5.10 | U2 `nfr-requirements/security-requirements.md` | Bad ids get 404 | 404, service still works | `src/api/api.test.ts` | build-and-test | Met |
| NFR5.11 | U2 `nfr-requirements/security-requirements.md` | 10 KB limit on all three calls | 413 both ways | `src/api/api.test.ts` | build-and-test | Met |
| NFR5.12 | U2 `nfr-requirements/security-requirements.md` | The service enforces every rule | Enforced | `src/domain/todoDomain.test.ts`; `src/api/api.test.ts` | build-and-test | Met |
| NFR5.13 | U2 `nfr-requirements/security-requirements.md` | Typed and stored text shown as plain text | Shown as text | `src/web/app.test.ts` (`happy-dom`) | build-and-test | Met |
| NFR6.1 | U1 `nfr-requirements/reliability-requirements.md` | Success only after saving | As required | `src/domain/todoDomain.test.ts` | build-and-test | Met |
| NFR6.2 | U1 `nfr-requirements/reliability-requirements.md` | A crash leaves a whole file | Old file intact when a save fails before the rename | `src/storage/fileStore.test.ts` | build-and-test | Met |
| NFR6.3 | U1 `nfr-requirements/reliability-requirements.md` | A failed save changes nothing | List kept, next change runs | `src/domain/todoDomain.test.ts` | build-and-test | Met |
| NFR6.4 | U1 `nfr-requirements/reliability-requirements.md` | Missing file starts empty; corrupt file stops startup | As required | `src/storage/fileStore.test.ts`; `scripts/process-check.mjs` | build-and-test | Met |
| NFR6.5 | U1 `nfr-requirements/reliability-requirements.md` | Added todos survive a restart | They do | `scripts/restart-check.mjs` | build-and-test | Met |
| NFR6.6 | U1 `nfr-requirements/reliability-requirements.md` | Clean stop, 5 s at most | As required | `scripts/process-check.mjs` | build-and-test | Met |
| NFR6.7 | U1 `nfr-requirements/reliability-requirements.md` | Bad or used port stops startup | As required | `scripts/process-check.mjs` | build-and-test | Met |
| NFR6.8 | U2 `nfr-requirements/reliability-requirements.md` | Changes survive a restart | They do | `scripts/restart-check.mjs` | build-and-test | Met |
| NFR6.9 | U2 `nfr-requirements/reliability-requirements.md` | A change that can't be saved is undone | As required | `src/domain/todoDomain.test.ts` | build-and-test | Met |
| NFR6.10 | U2 `nfr-requirements/reliability-requirements.md` | No write when nothing changes | None | `src/domain/todoDomain.test.ts` | build-and-test | Met |
| NFR6.11 | U2 `nfr-requirements/reliability-requirements.md` | Typed edits are kept | Kept in each case | `src/web/app.test.ts` (`happy-dom`) | build-and-test | Met |
| NFR6.12 | U2 `nfr-requirements/reliability-requirements.md` | Repeating a change is harmless | As required | `src/api/api.test.ts` | build-and-test | Met |
| NFR7.1 | U1 `nfr-requirements/observability-requirements.md` | Startup log line | All fields present | `src/log.test.ts` | build-and-test | Met |
| NFR7.2 | U1 `nfr-requirements/observability-requirements.md` | One line per request | As required | `src/api/api.test.ts` | build-and-test | Met |
| NFR7.3 | U1 `nfr-requirements/observability-requirements.md` | Errors logged with cause | As required | `src/api/api.test.ts` | build-and-test | Met |
| NFR7.4 | U1 `nfr-requirements/observability-requirements.md` | Shutdown log line | As required | `scripts/process-check.mjs` | build-and-test | Met |
| NFR7.5 | U1 `nfr-requirements/observability-requirements.md` | Todo text never logged | Never | `src/log.test.ts` | build-and-test | Met |
| NFR7.6 | U2 `nfr-requirements/observability-requirements.md` | A line for each change, with the id | As required | `src/api/api.test.ts` | build-and-test | Met |
| NFR7.7 | U2 `nfr-requirements/observability-requirements.md` | Failed saves logged with the request id | As required | `src/api/api.test.ts` | build-and-test | Met |
| NFR7.8 | U2 `nfr-requirements/observability-requirements.md` | Old and new text never logged | Never | `src/api/api.test.ts` | build-and-test | Met |
| NFR8.1 | U1 `nfr-requirements/tech-stack-decisions.md` | At least 80% of lines; tests and lint pass | 97.76%; all pass | Full coverage run; `npm run verify` | build-and-test | Met |
| NFR8.2 | U2 `nfr-requirements/tech-stack-decisions.md` | The same with U2 included | 97.76%; all pass | Full coverage run; `npm run verify` | build-and-test | Met |
| NFR9.1 | U1 `nfr-requirements/tech-stack-decisions.md` | Works in one current browser, checked by hand | Works in Chromium 156 | `test-results.md`, real browser | build-and-test | Met |
| NFR9.2 | U2 `nfr-requirements/tech-stack-decisions.md` | Works in Chrome, Edge, Firefox and Safari | Works in a Chromium browser; none of the four tried | `test-results.md`, real browser | None scheduled | Unverified |
| AC1.2.4 | `stories.md` | 200 todos within 1 s on the internal network | 12.8 ms at most on one machine; network not tried | `test-results.md`, real browser | performance-validation | Unverified |
| CI-1 | Testing Contract in both code plans | Tests run in CI before merge | CI Pipeline, later in this plan, sets up CI to run these tests before merge | `ci-pipeline` | ci-pipeline | N/A |

## Readiness

| Question | Answer |
|---|---|
| Ready to build? | Yes, from a fresh clone |
| Ready to test? | Yes, with one command and no setup |
| Ready to deploy? | Not yet. The checks above are open, and deployment is set up in a later step |

## Known limits

- **Node 22 hasn't been tried.** Everything ran on Node 26.
- **The GitHub workflow has never run.** Its file isn't on GitHub yet, because the access token used for pushing can't add workflow files.
- **DNS rebinding.** A hostile website that points its own domain name at the service can get past the origin check. This affects adding, completing, editing and deleting. The person approved U2's plan with this left open.
