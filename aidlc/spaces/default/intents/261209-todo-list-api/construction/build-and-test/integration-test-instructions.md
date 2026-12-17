# Integration Test Instructions

These tests check where the parts meet: the page with the API, the API with the todo rules and the data file, and U2's changes on top of U1's saving and restarting.

## Setup

Vitest, configured in `vitest.config.ts`. Run `npm ci` once. Every test makes its own temporary folder, starts servers on a free port and cleans up after itself.

## Automated tests

| Boundary | Covers | Command |
|---|---|---|
| API, todo rules and data file | Real server and real file: every endpoint, refusals, failed saves, 20 creates and 20 mixed changes sent together | `npx vitest run src/api/api.test.ts` |
| Page and API contract | The page's code against answers shaped like the service's, in `happy-dom` (a simulated browser) | `npx vitest run src/web/app.test.ts` |
| U1 and U2 across a restart | Add, complete, edit and delete on the built service, restart it, then compare | `npm run build && node scripts/restart-check.mjs` |
| Startup and shutdown | Bad port, port in use, corrupt file, second copy, stopping during a save | `npm run build && node scripts/process-check.mjs` |
| Speed with 200 todos | All five calls, median of 20, at most 200 ms | `npx vitest run src/api/perf.test.ts` |

## Coverage

The project's floor is 80% of lines, across both Units together. It is never lowered.

```bash
npx vitest run --coverage --exclude src/api/perf.test.ts
```

## Checks in a real browser

`happy-dom` doesn't behave exactly like a browser, so these are done on the built page. Use a throwaway data file:

```bash
TODO_DATA_FILE=/tmp/todo-check/todos.json npm start
```

1. **Keyboard only:** add, edit, cancel an edit with Escape, tick, open the delete dialog, leave it with Escape, then delete. The focus must always be visible and never get lost.
2. **Screen reader:** repeat step 1. Each control must name its todo, and each result or error must be read out.
3. **Browsers:** repeat step 1 in current Chrome, Edge, Firefox and Safari. Also press Escape in the dialog while a delete is running: nothing should happen.
4. **Speed on the internal network:** from another machine, with 200 todos, the list and each change must show within 1 second. The service has to run with `HOST=0.0.0.0` for this.
5. **200% zoom:** nothing is cut off and there is no sideways scrolling.
