# Bolt Plan — Team Todo List

A **Bolt** is one build pass over a piece of the work that ends in something that runs. This plan orders the two Units from `inception/units-generation/unit-of-work.md` into two Bolts [Q1]. The order follows the only path the dependency graph in `unit-of-work-dependency.md` allows: U2 depends on U1. The stories each Bolt delivers come from `unit-of-work-story-map.md`, which maps them from `inception/user-stories/stories.md`.

Way of working (team.md):
- Each Bolt goes on a short-lived branch cut from `main`.
- The branch is squash-merged into `main` as one commit named after the Bolt.
- Bolts run one after the other, not in parallel.

## Bolt 1 — `u1-walking-skeleton` (walking skeleton)

- **Units:** U1 `u1-walking-skeleton`.
- **Walking skeleton:** Yes. This is the thinnest version that runs the whole way through: the page adds a todo, the service saves it to the local JSON file, and the todo is still listed after a restart (team.md, Walking Skeleton).
- **Stories:** US1.1 Add, US1.2 See the list, US1.6 Keep across restarts.
- **Proves these parts of the design:**
  - WebUi calls HttpApi, which calls TodoDomain, which calls TodoStorage (`inception/domain-design/components.md`).
  - Contract C1's list and create endpoints and its error shape (`inception/contract-design/contract-summary.md`).
  - The one-at-a-time change queue (ADR-002).
  - Saving through a temporary file and rename (ADR-003).
- **Definition of Done:**
  - Acceptance criteria AC1.1.x, AC1.2.x and AC1.6.x pass.
  - `npm run verify` exists and passes: lint, typecheck, and Vitest with at least 80% line coverage. It includes the end-to-end restart test through the page and the API.
  - First run, an unreadable file, and a failed save behave as FR6.3–FR6.5 in `inception/requirements-analysis/requirements.md` require.
  - The startup log line shows host, port and data file.
  - You approve the skeleton checkpoint before Bolt 2 starts.
- **Confidence hypothesis:** A todo added through the page is never lost. It survives a normal restart, a crash mid-save keeps the previous list, and a failed save is refused rather than silently dropped. This addresses the team's biggest worry [Q3].
- **Expected demo:**
  1. Run `npm start`.
  2. Open the page and add "Book room for Friday demo".
  3. Stop and restart the service.
  4. Reload the page: the todo is still listed.
  5. Also show the empty list on first run and the error on an unreadable data file.

## Bolt 2 — `u2-change-todos`

- **Units:** U2 `u2-change-todos`.
- **Walking skeleton:** No.
- **Stories:** US1.3 Complete, US1.4 Edit, US1.5 Delete.
- **Definition of Done:**
  - Acceptance criteria AC1.3.x, AC1.4.x and AC1.5.x pass.
  - The endpoints for complete, edit and delete follow contract C1, including `NOT_FOUND`, `TODO_DONE` and `SAVE_FAILED`.
  - The delete dialog, the done state, the failure banners and the focus rules match `inception/refined-mockups/mockups.md` and `interaction-spec.md`.
  - `npm run verify` passes, with coverage still at least 80%.
- **Confidence hypothesis:** Changes from several people on the shared list behave predictably. The last change wins, done todos stay done and can't be edited, and acting on a deleted todo reloads the list without corrupting anything.
- **Expected demo:**
  1. Complete a todo: it shows ticked, crossed out and "(done)", with no Edit button.
  2. Edit another todo's text.
  3. Delete one after confirming.
  4. Delete a todo in a second tab, then try to complete it in the first: "This todo no longer exists" appears and the list reloads.
