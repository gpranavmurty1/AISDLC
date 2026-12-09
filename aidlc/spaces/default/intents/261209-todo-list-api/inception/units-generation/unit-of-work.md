# Units of Work — Team Todo List

The work is split into two vertical slices. Each one runs through all four building blocks from `inception/domain-design/components.md` (WebUi, HttpApi, TodoDomain, TodoStorage). It covers the requirements in `inception/requirements-analysis/requirements.md`: U1 covers FR1, FR2, FR6 and the create and list parts of FR7; U2 covers FR3, FR4, FR5 and the rest of FR7. The split follows the answers in `units-generation-questions.md` (Q1–Q3). The order the Units are built in is decided in Delivery Planning.

## Units

| Unit ID | Directory | Kind | Size | Deployment |
|---|---|---|---|---|
| U1 | `u1-walking-skeleton` | service | M | Shared: the one Node.js process |
| U2 | `u2-change-todos` | service | M | Shared: the same process, extending U1 |

One Node.js process serves both the API and the page's files. It is started with an `npm` script on one machine, with host, port and data file path set by environment variables that have documented defaults [Q2][ADR-004][team.md Deployment].

## U1 — `u1-walking-skeleton`

**Description:** This is the thinnest end-to-end product. A person opens the page, adds a todo, and sees the list. The service saves the list safely to the local JSON file, and the todo is still there after a restart. It is the team's walking skeleton [Q1][team.md Walking Skeleton].

**Boundaries:** Create and list only. Complete, edit and delete are not built here.

**Responsibilities by building block:**
- **WebUi:**
  - Page shell with the "Team Todos" heading.
  - AddTodoForm, including the inline field error that keeps typed text.
  - The todo list showing each todo's text and done state, read-only in this Unit.
  - Empty view, loading view, and error view with "Try again".
  - The StatusRegion announcing "Todo added".
  - Mockup screens A (add and list parts), B, C, D, and G for a failed add.
  - Focus after Add, and plain-text rendering.
  - The accessibility checklist items that apply to these screens.
- **HttpApi:**
  - The list and create endpoints.
  - The 10 KB body limit and request shape checks.
  - The error shapes used by create (refused text, save failed).
  - Serving the page's files.
  - Request and error logging.
- **TodoDomain:**
  - The Todo entity.
  - The trim and 1–200 character rule.
  - New todos are not done and go to the end of the list.
  - The one-at-a-time change queue with save-before-success (ADR-002).
  - The in-memory list used for listing.
- **TodoStorage:**
  - Load at startup, including first run (empty list) and an unreadable file (refuse to start, name the file, don't overwrite).
  - Safe save through a temporary file and rename (ADR-003).
  - Reporting save failures such as a full disk [Q3].
- **Startup (entry point):**
  - Read configuration and wire the blocks.
  - Log host, port and data file at startup.
  - Exit with a clear message on a bad data file.

**Implementation notes:**
- Prove the slice with one verification command. It starts the service on a temporary data file, creates a todo through the API, restarts, and checks the list still has it (team.md, Walking Skeleton).
- Test-after with Vitest. Test each layer once it is written. The 80% line coverage floor applies.

## U2 — `u2-change-todos`

**Description:** Changing todos that already exist: complete, edit text, and delete, with the page states those actions need [Q1].

**Boundaries:** Builds on U1's page, API, rules and storage, adding operations to them. It does not change how U1 saves or loads.

**Responsibilities by building block:**
- **WebUi:**
  - TodoRow controls: the tick box; Edit with Save and Cancel; Delete.
  - The done state: ticked, disabled, crossed out, the word "(done)", no Edit.
  - ConfirmDeleteDialog.
  - Failure banners for complete, edit and delete, and "This todo no longer exists" with a list reload.
  - Focus rules after Save, Cancel and Delete.
  - Announcing "Todo completed", "Todo updated" and "Todo deleted".
  - Mockup screens A (row controls), E, F, and G for change failures.
- **HttpApi:**
  - The complete, edit and delete endpoints.
  - Their error shapes: not found, done todo can't be edited, refused text, save failed.
- **TodoDomain:**
  - Completing is one-way, and completing a done todo succeeds with no change.
  - Editing uses the 1–200 character rule and is refused for done todos.
  - Deleting works for any todo.
  - Unknown ids are refused as not found.
  - All of these run through U1's queue.
- **TodoStorage:** No new behaviour. It reuses U1's safe save.

**Implementation notes:**
- Test-after with Vitest, including API-level tests for complete, edit and delete. Each covers the happy path and at least two error cases (team.md, Testing Posture).

## Assumptions & Open Questions

- The startup entry point, which wires the blocks and checks configuration, is built in U1 as part of the service. It is not a building block of its own. This answers Domain Design review point R-01. [assumption]
