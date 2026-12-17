# Test Results

Run on 17 December 2026 on one Mac with Node 26.13.1, from commit `5649cda`.

**Every command passed. Six targets are still Unverified**, because they need other browsers, a screen reader or a second machine on the internal network.

## Build

A fresh clone was installed with `npm ci`, then checked with `npm run verify`. Both exited with code 0. `npm audit` found no known vulnerabilities.

## Commands

| Command | Exit code | Result |
|---|---|---|
| `npm ci` in a fresh clone | 0 | No vulnerabilities reported |
| `npm run verify` in a fresh clone | 0 | All steps passed |
| U1 tests (8 files) | 0 | 203 passed |
| U2 tests (3 files) | 0 | 152 passed. U1's command runs the same tests |
| `npx vitest run --coverage --exclude src/api/perf.test.ts` | 0 | 203 passed, 97.76% of lines |
| `npx vitest run src/api/perf.test.ts` | 0 | 1 passed |
| `npm run build` | 0 | Built |
| `node scripts/restart-check.mjs` | 0 | Added, completed, edited and deleted todos are the same after a restart |
| `node scripts/process-check.mjs` | 0 | 6 checks passed |

Totals: 204 different tests, 204 passed, 0 failed, 0 skipped.

| Test file | Tests |
|---|---|
| `src/domain/todo.test.ts` | 19 |
| `src/domain/todoDomain.test.ts` | 26 |
| `src/storage/fileStore.test.ts` | 9 |
| `src/storage/lock.test.ts` | 6 |
| `src/api/api.test.ts` | 60 |
| `src/api/perf.test.ts` | 1 |
| `src/config.test.ts` | 11 |
| `src/log.test.ts` | 6 |
| `src/web/app.test.ts` (in `happy-dom`) | 66 |

## Coverage

| Measure | Result |
|---|---|
| Lines | 97.76% (832 of 851), floor 80% |
| Statements | 97.81% |
| Branches | 91.55% |
| Functions | 99.47% |

`src/main.ts` and `src/web/main.ts` are left out of the measurement, as the U1 plan says. The restart and process checks run them.

## Speed of the service

Medians of 20 calls with at least 200 todos stored. The limit is 200 ms.

| List | Create | Complete | Edit | Delete |
|---|---|---|---|---|
| 0.44 ms | 8.17 ms | 8.05 ms | 10.48 ms | 10.76 ms |

## Checks in a real browser

Run on the built page in the desktop app's built-in browser, which is based on Chromium 156. The browser and the service were on the same machine.

**Speed with about 200 todos**, five runs each, from the action until the page had changed:

| Action | Median | Slowest |
|---|---|---|
| Open the page with the whole list | 12.1 ms | 12.8 ms |
| Add | 10.4 ms | 12.2 ms |
| Complete | 13.0 ms | 15.7 ms |
| Edit | 11.5 ms | 13.1 ms |
| Delete | 11.1 ms | 13.7 ms |

The list was opened inside a frame in an already open page, with the browser warmed up. A first visit takes longer.

**Keyboard only**, with real key presses. Everything passed:

| Step | Result |
|---|---|
| Open the page | Focus in "New todo" |
| Add with Enter | "Todo added"; focus stays in "New todo" |
| Edit, then save with Enter | "Todo updated"; focus on the todo's Edit button |
| Cancel an edit with Escape | Text unchanged; focus on Edit |
| Tick with Space | "(done)" shown, "Todo completed"; focus on Delete |
| Open the delete dialog | Focus on Cancel; Tab stays inside the dialog |
| Leave the dialog with Escape | Nothing deleted; focus back on Delete |
| Delete with Enter | "Todo deleted"; focus in "New todo" |

Every control that was focused showed an outline.

**200% zoom**, imitated with a 640-pixel-wide window and a 200-letter word in the list: no sideways scrolling and no control cut off.

During these checks, one test todo was deleted from a confirmation box the timing script had left open. The service log shows one ordinary delete request, long after the script had stopped, so it came from the visible page and isn't a fault.

## Failures

No command failed. Six targets couldn't be checked here.

| Targets | What is missing | Is a code change needed? |
|---|---|---|
| NFR1.3, NFR1.4, NFR1.6, AC1.2.4 | A run from a second machine on the internal network | None known. The same actions took under 16 ms on one machine, against a limit of 1 second |
| NFR3.2 | A pass with a screen reader | None known. The keyboard part passed, and labels and announcements are tested in `happy-dom` |
| NFR9.2 | Chrome, Edge, Firefox and Safari themselves | None known. The page works in a Chromium browser |

Also not run: Node 22, which is the oldest version the project supports, and the GitHub workflow.

## Target Verification Matrix

The full matrix is in `build-and-test-summary.md`: 51 targets Met, 6 Unverified, 0 Not Met, and 1 not applicable yet.
