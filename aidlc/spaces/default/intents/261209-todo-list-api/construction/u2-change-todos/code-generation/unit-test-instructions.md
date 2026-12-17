# Unit Test Instructions — U2 `u2-change-todos`

## Test framework setup

Nothing new to set up. U2 uses the Vitest configuration U1 created (`vitest.config.ts`). Install once with `npm ci` from the workspace root. Tests create their own temp folders and start servers on port 0.

U2's tests join the existing test file of each layer, in their own `describe` blocks. The commands below therefore also run U1's tests in those files, which checks that U2 didn't break them.

## How to run this Unit's tests

Every command runs from the workspace root.

Domain, API and page tests:

```bash
npx vitest run src/domain/todoDomain.test.ts src/api/api.test.ts src/web/app.test.ts
```

Performance test (NFR1.5), on its own and without coverage:

```bash
npx vitest run src/api/perf.test.ts
```

Restart check (NFR6.8), after a build:

```bash
npm run build && node scripts/restart-check.mjs
```

## Expected coverage targets

- Project-wide floor: at least 80% line coverage (team Testing Posture, NFR8.2), set in `vitest.config.ts`. Build and Test checks it on the full suite with `npx vitest run --coverage --exclude src/api/perf.test.ts`. It is never lowered.
- Coverage is not judged on the Unit-scoped commands above.

## Mocking and stubbing guidance

- Domain tests use the in-memory fake store already in `todoDomain.test.ts`, which can fail and delay on demand.
- API tests use the real server, domain and file store on a temp data file. Failed saves use a store that fails.
- Page tests replace `fetch` with a mock, in the order the page is expected to call it. A 204 answer is `new Response(null, { status: 204 })`.
- `happy-dom` may not support everything a modal `<dialog>` does. Test what the page's own code does (opening, focus on Cancel, stopping Escape while deleting). If `showModal` is missing, add a minimal stand-in in the test file only, never in the page. Focus staying inside the dialog is checked by hand.

## Checks by hand

These can't be automated here, and the person does them before U2 is approved:
- Complete, edit and delete using the keyboard only, then with a screen reader (NFR3.2).
- The same in the browsers the team uses, including Escape in the dialog while a delete is running (NFR9.2).
- Each change shows on the page within 1 second with 200 todos (NFR1.6).

## Test data management

Each test creates its own temp folder and removes it afterwards. The performance test seeds 200 todos, half of them not done.
