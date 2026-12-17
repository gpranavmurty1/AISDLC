# Code Generation Plan — U2 `u2-change-todos`

## Summary

- Builds: completing, editing and deleting todos, in the service and on the page, with a delete dialog and a banner for failures.
- Touches: `src/domain/`, `src/api/`, `src/web/`, `scripts/restart-check.mjs` and `README.md`. No new dependency, setting or data file change.
- Tests: about 45 new Vitest tests (domain 11, API 14, page 20), three more timed calls in the speed test, and a longer restart check.

Sources, under `construction/u2-change-todos/`: the functional design (`functional-design/functional-spec.md`, `rules.md`, `entities.md`), the quality requirements (`nfr-requirements/`) and the quality design (`nfr-design/`). Contracts C1 and C2 are in `inception/contract-design/contract-summary.md`, and the page's look is in `inception/refined-mockups/`. Infrastructure Design was skipped because U2 changes no infrastructure. Methodology is test-after: each layer is built, then tested. Stories: US1.3 (complete), US1.4 (edit), US1.5 (delete).

## Steps

- [x] **Step 1 — Check the starting point.** Run the commands in `unit-test-instructions.md` and confirm they pass before anything changes. The project structure, configuration and test runner are U1's and stay as they are.
- [x] **Step 2 — Data model: implement (US1.3, US1.4).** `src/domain/todo.ts`: `ChangeResult` gains the form `{ unchanged: Success }` (BR7.5). `Todo`, `TodoFile` and `Outcome` don't change, and neither does the data file.
- [x] **Step 3 — Business logic: implement (US1.3, US1.4, US1.5).** `src/domain/todoDomain.ts`:
  - The queue step resolves an `unchanged` result without saving (BR7.5, NFR6.10).
  - `complete(id)`: not found, already done (unchanged), or marked done in its place (BR7.1).
  - `edit(id, text)`: checks that the todo exists, then that it isn't done, then the text; the same text is unchanged (BR7.2).
  - `remove(id)`: not found, or removed with the order kept (BR7.3).
  - Every check runs on the change's turn. A changed todo is a new object, never the old one modified (NFR6.9).
- [x] **Step 4 — Data model and business logic: tests.** `src/domain/todoDomain.test.ts`, about 11 tests:
  - Complete keeps the place, text and creation time. Completing again succeeds without saving, even when the store fails.
  - Edit trims and replaces the text. Refusals: unknown id, done todo, empty or too-long text, and a done todo with bad text refused as done. The same text doesn't save.
  - Delete removes done and not-done todos and keeps the order. A second delete is not found.
  - A failed save of a complete, an edit and a delete each leaves the list and its todos as they were, and the next change still runs.
  - Order: edit then edit (the later text stays), complete then edit (refused as done), delete then edit (refused as not found).
- [x] **Step 5 — API: implement (US1.3, US1.4, US1.5).**
  - `src/api/router.ts`: routes for `/api/todos/{id}` (PATCH, DELETE) and `/api/todos/{id}/complete` (POST). Split the path first, then decode the id once; an empty id or one that can't be decoded answers 404. Wrong methods answer 405 with that path's `Allow`. The origin check stays in its one place, before every handler (BR8.1, BR8.2, NFR5.9, NFR5.10).
  - `TodoOperations` includes `complete`, `edit` and `remove`. Each handler passes `reportSaveFailure` (NFR7.7).
  - `src/api/body.ts`: a size-only check for complete and delete, sharing the existing reader (NFR5.11).
  - `src/api/errors.ts`: a 204 answer with no body. The messages for "not found" and "done" already exist.
- [x] **Step 6 — API: tests.** `src/api/api.test.ts`, about 14 tests:
  - Complete 200, and again 200. Edit 200 with trimmed text. Delete 204 with an empty body, then 404.
  - Edit refusals: empty text 400, malformed body 400, done todo 409, unknown id 404.
  - Ids that aren't a UUID, are very long, hold an encoded slash, or can't be decoded answer 404, and the service still works afterwards.
  - Wrong methods answer 405 with the right `Allow`.
  - Each endpoint refuses a foreign Origin, and a request with neither Origin nor Sec-Fetch-Site, with 403 and no change.
  - Each endpoint refuses an 11 KB body with 413, declared and streamed. The size is checked before the id, so an oversized body for an unknown id also gives 413. A small body on complete and delete is ignored.
  - A failed save answers 500 and logs the cause with the request's id. No log call holds a todo's old or new text.
  - 20 mixed changes sent together end in a list that fits the answers and matches the data file (NFR2.6).
- [x] **Step 7 — API: speed test.** `src/api/perf.test.ts`: add the median of 20 completes, 20 edits and 20 deletes, each at most 200 ms, as `performance-design.md` sets out (NFR1.5).
- [x] **Step 8 — Page: implement the requests (US1.3, US1.4, US1.5).** `src/web/api.ts`: requests take an address, with the id passed through `encodeURIComponent`. A 204 is accepted without reading a body. `RequestFailure` carries the service's error code, so the page can tell "gone" from "done" from "text refused". Add `completeTodo`, `editTodo` and `deleteTodo`.
- [x] **Step 9 — Page: implement rows, dialog and banner (US1.3, US1.4, US1.5).**
  - `src/web/index.html`: the banner (`role="alert"`) above the list and outside the list and error views, and one `<dialog>` with a title, the todo's text, Cancel and Delete.
  - `src/web/row.ts` (new; `createRow` moves here from `app.ts`): the row shown normally, when done, and when editing, with the labels in BR9.12 and `data-testid` on every control.
  - `src/web/deleteDialog.ts` (new): opens with focus on Cancel, does nothing on Escape while deleting (BR9.7, `logical-components.md`).
  - `src/web/app.ts`: the flows below. If it grows hard to follow, the edit flow may move to its own file in `src/web/`.
    - Complete: the row changes only after the answer (BR9.6).
    - Edit: one at a time, other rows' controls off, and the open edit kept apart from the rows (BR9.1–BR9.5).
    - Delete: BR9.7 and BR9.8.
    - Todo gone, or no answer: reload and say why (BR9.4, BR9.9).
    - A save with no clear answer: Save always sends, and Cancel reloads the list (`reliability-design.md`).
    - Answers arriving during a reload, and repeat presses (BR9.10).
    - Focus after each action, as in the table in `logical-components.md`; loading no longer moves focus by itself (NFR3.3).
    - The banner clears on the next action (BR9.11).
  - `src/web/styles.css`: row buttons, edit mode, dialog and banner, from `inception/refined-mockups/`. No inline styles, so the page's security policy stays as it is.
- [x] **Step 10 — Page: tests.** `src/web/app.test.ts`, about 20 tests. The helper that reads rows changes to read the todo's text and "(done)" only, because rows now also hold buttons; what U1's tests check stays the same.
  - Rows: labels name the todo; a done row has Delete and no Edit; markup in a todo's text shows as text in the row, dialog, edit field and banner; 200 rows all show their controls.
  - Complete: success, announcement and focus; a failure unticks the box and shows the banner; a todo that is gone; a timeout where it was saved, and one where it wasn't; a second press sends nothing.
  - Edit: success by Enter and by Save; Cancel and Escape; unchanged text sends nothing; bad text; a failed save keeps the text.
  - Edit, harder cases: one edit at a time; gone and done show the typed text, also when the reload fails; an add that times out keeps the open edit and its focus; after a timeout, Cancel reloads and Save sends even the original text.
  - Delete: focus on Cancel; Cancel and Escape; success, with the empty view after the last one; a failure; a todo that is gone; Escape while deleting.
  - Banner: cleared by the next action.
- [x] **Step 11 — Restart check (all three stories).** `scripts/restart-check.mjs`: add four todos, complete one, edit one, delete one, restart, and compare the whole list (NFR6.8).
- [x] **Step 12 — Documentation and full check.** `README.md` (written in U1):
  - What people can do now, the three new requests with a curl example, and the story table.
  - Anyone who can reach the service can also delete todos, deleting can't be undone, and copying the data file is the way back (NFR4.4).
  - The speed limits in `npm run verify` now cover complete, edit and delete.

  Then run `npm run verify`.

## Not in this plan

- **Checking the host name (DNS rebinding).** A hostile website that points its own domain name at the service's address can get past the check that changes come from the todo page. U1's "add" already has this gap (`nfr-design/security-design.md`). Closing it needs a list of allowed host names and a new setting, which nobody has asked for yet, so it is the person's decision.
- **Shortening ids in the log.** The log writes the request path as sent, and an id can be up to about 16 KB, the limit Node puts on a request's headers. It is harmless for an internal service.

## Story Traceability

| Story | Steps |
|---|---|
| US1.3 Complete a todo | 2, 3, 4, 5, 6, 7, 8, 9, 10, 11 |
| US1.4 Edit a todo's text | 2, 3, 4, 5, 6, 7, 8, 9, 10, 11 |
| US1.5 Delete a todo | 3, 4, 5, 6, 7, 8, 9, 10, 11 |

## Testing Contract

```json
{
  "version": 1,
  "methodology": "test-after",
  "source": "team",
  "ordering": "For each testable layer, we implement the layer first and then write and run that layer's Vitest tests before moving on to the next layer.",
  "scope": "feature",
  "test_strategy": "standard",
  "project_type": "greenfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop`, `classic` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    },
    {
      "layer": "team",
      "text": "- **Methodology**: test-after\n- **Methodology evidence**: Affirmed in the interview (Q3, answer A: \"Write each part, then its tests\"); matches the org default and the project's named test tool, Vitest. Nobody asked for test-first.\n- **Ordering**: For each testable layer, we implement the layer first and then write and run that layer's Vitest tests before moving on to the next layer.\n- **Coverage floor**: at least 80% line coverage, measured by Vitest's coverage reporter (Q3).\n- **Test strategy**: Standard — unit tests for the todo logic and storage, plus API-level tests for create, list, complete, edit and delete, each covering the happy path and at least two error or edge cases (for example empty text, unknown todo id, unreadable JSON file).\n- **Merge gate**: the full Vitest suite runs and all tests pass before anything is merged into `main` (Q3); the coverage floor is never lowered to make a run pass."
    }
  ],
  "obligations": {
    "strategy": "standard",
    "strategy_volume": [
      "Five to eight tests per component.",
      "Unit tests plus integration tests for key boundaries.",
      "Add E2E, performance, or security tests when requirements demand them."
    ],
    "scope_floor": [
      "Meet an 80% line-coverage floor.",
      "Run the selected tests in CI before merge."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "test-after",
    "runner_step": "Bootstrap the minimal test runner/configuration and record the exact unit-scoped command.",
    "runner_ready_before_first_test": true,
    "testable_layers": [
      "Data model / database behavior",
      "Repository / data access",
      "Business logic",
      "API / endpoint",
      "Frontend behavior"
    ],
    "steps": [
      "Project structure and production configuration skeleton.",
      "Bootstrap the minimal test runner/configuration and record the exact unit-scoped command.",
      "Data model / database behavior - implement.",
      "Data model / database behavior - write and run its tests after implementation.",
      "Repository / data access - implement.",
      "Repository / data access - write and run its tests after implementation.",
      "Business logic - implement.",
      "Business logic - write and run its tests after implementation.",
      "API / endpoint - implement.",
      "API / endpoint - write and run its tests after implementation.",
      "Frontend behavior - implement.",
      "Frontend behavior - write and run its tests after implementation.",
      "Environment/build configuration.",
      "Documentation and traceability."
    ]
  },
  "input_sha256": "sha256:c97871de4eb3711f172c983f45b68cc4e4a15c6fa4dfd19a3cf7a28852b54afb",
  "contract_sha256": "sha256:3d202e9b0dd94be18ac99d9a8f7b4623cd5409a0b12b66256a8bf2a4fa1f2b3f"
}
```
