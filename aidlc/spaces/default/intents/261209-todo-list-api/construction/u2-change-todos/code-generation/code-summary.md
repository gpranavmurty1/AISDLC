# Code Summary — U2 `u2-change-todos`

People can now tick todos off, edit their text and delete them, on the page and through the API. Changes survive a restart. All 12 plan steps are done.

## Files

| Area | Files |
|---|---|
| Domain | `src/domain/todo.ts` (the `unchanged` result), `src/domain/todoDomain.ts` (complete, edit, remove) |
| HTTP API | `src/api/router.ts` (addresses with an id), `body.ts` (size-only check), `errors.ts` (204 answer) |
| Page | `src/web/index.html`, `styles.css`, `api.ts`, `app.ts` (add, complete, delete), and new: `editFlow.ts` (edit), `row.ts` (rows), `deleteDialog.ts`, `page.ts` (what the page remembers, loading, focus, messages) |
| Tests | `src/domain/todoDomain.test.ts`, `src/api/api.test.ts`, `src/api/perf.test.ts`, `src/web/app.test.ts`, `scripts/restart-check.mjs` |
| Documentation | `README.md` |

## Key decisions

- **Focus:** an answer never moves the focus away from a control the person has gone to since. Reloads follow the focus table in `logical-components.md`, but leave the focus alone while the delete dialog is open.
- **Banner:** typed text in the banner isn't pushed out by a later failure. The new message is added after it.
- **While saving or deleting:** Save, Cancel and the dialog's buttons are marked `aria-disabled` and ignored, so the keyboard focus isn't lost. `interaction-spec.md` says "disabled".
- **Lost connection on complete or delete:** shows the failure banner without a reload. Only a timeout reloads.
- **An add that succeeds while a reload fails** still clears the field, so nobody adds the todo twice.
- **Styles:** the main-button style is now a class, so an edit's Save doesn't look like the page's main button.

## Test results

`npm run verify` passed on Node 26, run twice: by the developer, then again independently afterwards.

| Check | Result |
|---|---|
| Type check, ESLint, Prettier | Pass |
| Tests with coverage | 203 passed in 8 files (113 before U2) |
| Line coverage | 97.76% (floor 80%) |
| Speed test, at least 200 todos | Pass. Medians from a separate run: list 0.41 ms, create 8.74, complete 9.43, edit 10.05, delete 10.15; limit 200 ms |
| Build | Pass |
| Restart check, with complete, edit and delete | Pass |
| Process check (U1) | Pass, 6 checks |

The plan estimated 45 new tests. There are 90, because each case of a table-driven test counts as one.

The developer also broke four behaviours on purpose, and the matching tests failed each time: changing a todo in place, the "uncertain save" flag, waiting for a reload, and blocking Escape.

The built page was tried in the desktop app's built-in browser: add, tick, edit, a todo deleted by someone else during an edit, cancelling and confirming a delete, and a delete with the service stopped. Each behaved as designed.

## Not run or not verified

- The checks by hand in `unit-test-instructions.md`: full keyboard pass, screen reader, the team's browsers, and each change showing within 1 second (NFR1.6, NFR3.2, NFR9.2). 200% zoom hasn't been checked either.
- Nothing has run on Node 22, only Node 26. The GitHub workflow hasn't run, because the workflow file isn't on GitHub yet.
- `happy-dom` doesn't submit a form on Enter, so the page test submits the edit form directly. A real Enter worked in the built-in browser.

## Deviations from the plan

1. **Two files for the edit flow instead of one.** `editFlow.ts` and `app.ts` share the page's state, so that part moved to `page.ts`.
2. **More U1 tests changed than the row helper.** What they check is the same:
   - The unknown-address test used `/api/todos/1`, which is now a real address. It uses `/api/todos/1/nothing`.
   - The load-error test looked for the page's first alert region, which is now the banner. It looks in the load error view.
   - The done-box test reads boxes in done rows only.
   - The stub for a handler that throws has the three new operations.
3. **An edit stays uncertain until a save succeeds.** `reliability-design.md` says until the service answers. If a save times out and the next try gets an error, the page still can't know which text is stored, so ending the uncertainty there could leave the wrong text saved.

## Where the design documents disagree

| Question | Documents | What the code does |
|---|---|---|
| Focus after cancelling an uncertain edit | BR9.2 says Edit; `logical-components.md` says "New todo" after a reload | "New todo" |
| Focus after a reload caused by a complete while an edit is open | BR9.9 says "New todo"; NFR3.3 says the edit field | The edit field |
| A complete times out and the todo is then gone | BR9.9 gives "Couldn't mark this todo done. Try again."; FR7.6 would say it no longer exists | BR9.9's message |
| "Not found" arrives during a reload | BR9.10 says to ignore it; FR7.6 says to tell the person | Tells the person |

## Known gap

A hostile website that points its own domain name at the service's address can get past the origin check (DNS rebinding). U1's add has the same gap. The plan left it out, and the person approved the plan that way.
