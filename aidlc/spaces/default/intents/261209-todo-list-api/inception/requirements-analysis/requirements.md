# Requirements — Team Todo List

## Sources

- Initial description: "Add a todo list API with create, list and complete endpoints" [desc]
- Workflow-selected scope: `feature` [scope]
- Intent statement: `ideation/intent-capture/intent-statement.md`
- Scope document and backlog: `ideation/scope-definition/scope-document.md`, `intent-backlog.md`
- Rough mockups: `ideation/rough-mockups/wireframes.md`, `user-flow.md`, and the accepted review findings R-01 to R-05
- Team practices: `inception/practices-discovery/team-practices.md`
- This stage's answers: `requirements-analysis-questions.md` [Q1]–[Q6]

## Intent Analysis

A small internal team wants one shared todo list it actually uses every day [intent-statement]. The request named an API with create, list and complete [desc]. Scope Definition added edit, delete, a simple web page, and keeping todos across restarts, because daily use by people needs them [scope-document Q1, Q2, Q5]. Success is at least half the team using it daily. That is judged by the team in its daily update, not measured by the product [Q1].

- **Type:** new feature, greenfield
- **Scope:** one service plus one web page, a single component boundary
- **Complexity:** simple. Straightforward create/read/update/delete, one user role, no integrations.

## Functional Requirements

### FR1 — Create a todo
- **FR1.1** A todo is created from text of 1 to 200 characters after leading and trailing spaces are trimmed. [Q3][desc]
- **FR1.2** Text that is empty, only spaces, or longer than 200 characters is refused with a message naming the problem; nothing is stored. [Q3][mockup R-03]
- **FR1.3** A new todo is not done, gets a unique identifier, and appears at the end of the list. [user-flow assumption]

**Acceptance:** Given the list has 2 todos, When someone creates "Book room", Then the list has 3 todos and "Book room" is last and not done. Given someone submits "   ", When the request is handled, Then it is refused with "A todo needs some text" and the list is unchanged.

### FR2 — List todos
- **FR2.1** Listing returns every todo on the shared list in creation order, each with its identifier, text and done state. [desc][scope-document]
- **FR2.2** An empty list returns no todos, without an error; the page shows "No todos yet. Add the first one above." [wireframes 1a]

**Acceptance:** Given 3 todos were created in order A, B, C, When the list is requested, Then it returns A, B, C with their done states.

### FR3 — Complete a todo
- **FR3.1** Completing a todo marks it done; it stays in its place in the list. [desc][rough-mockups Q2]
- **FR3.2** Completing a todo that is already done succeeds and leaves it done (no error, no change). [corner: double submit]
- **FR3.3** A done todo cannot be marked not done; reopening is not offered. [scope-document Q4][Q2]
- **FR3.4** Completing a todo that does not exist is refused with "not found". [corner: dangling reference]

**Acceptance:** Given todo A is not done, When A is completed twice, Then A is done and the list order is unchanged.

### FR4 — Edit a todo's text
- **FR4.1** Editing replaces a not-done todo's text, using the same 1–200 character rule as FR1. [scope-document Q1][Q3]
- **FR4.2** Editing a done todo is refused with "Completed todos can't be edited"; the text is unchanged. [Q2]
- **FR4.3** Editing a todo that does not exist is refused with "not found". [corner: dangling reference]

**Acceptance:** Given todo A is done, When someone edits A, Then the edit is refused and A's text is unchanged.

### FR5 — Delete a todo
- **FR5.1** Deleting removes a todo, done or not, from the shared list for everyone. [scope-document Q1][Q2]
- **FR5.2** Deleting a todo that does not exist is refused with "not found". [corner: dangling reference]

**Acceptance:** Given todos A and B, When A is deleted, Then the list holds only B.

### FR6 — Keep todos across restarts
- **FR6.1** Every accepted change is saved before success is reported, and todos are unchanged after the service restarts. [scope-document Q5][team-practices Walking Skeleton]
- **FR6.2** Saving never leaves a half-written data file: a crash during a save keeps the previous good list. [corner: half-written file]
- **FR6.3** On first run with no data file, the service starts with an empty list. [corner: first run]
- **FR6.4** If the data file exists but cannot be read as a todo list, the service does not start, names the file and the problem, and does not overwrite it. [corner: malformed input]
- **FR6.5** If a save fails (for example disk full), the change is refused with an error, and the previous list is kept. [corner: disk full]

**Acceptance:** Given 3 todos with one done, When the service is stopped and started again, Then the list shows the same 3 todos and done states.

### FR7 — The web page
- **FR7.1** One desktop page lets a person create, list, complete, edit and delete todos on the shared list. [scope-document Q2][rough-mockups Q1]
- **FR7.2** A done todo shows a ticked, disabled box and the word "done" for screen readers, with its text crossed out; it has no Edit button but keeps Delete. [Q2][mockup R-01, R-04]
- **FR7.3** Delete asks "Delete this todo?" with the todo's text; Cancel or Escape changes nothing. [rough-mockups Q3]
- **FR7.4** Loading, empty and error states are three different views; the error view says the list couldn't be reached and offers "Try again". [wireframes 1d][corner: screens]
- **FR7.5** If adding or editing fails, the page shows the error and keeps what the person typed; if a complete or delete fails, the row is shown as before with the error. [mockup R-02]
- **FR7.6** If a person acts on a todo someone else has deleted, the page says "This todo no longer exists" and reloads the list. [mockup R-02]
- **FR7.7** Refused text (empty or over 200 characters) is explained by a message next to the field, announced to screen readers; the Add button stays enabled. [mockup R-03]
- **FR7.8** After Add, focus returns to the "New todo" field; after Save, to that row's Edit button; after a confirmed Delete, to the "New todo" field. [mockup R-04]
- **FR7.9** Long text wraps within the row without breaking the layout; todo text is always shown as plain text, never run as markup. [mockup R-04][corner: text markup]

### FR8 — Changes from several people
- **FR8.1** When two changes to the same todo arrive close together, the later one wins; no change corrupts the list or the data file. [Q4][corner: concurrency]
- **FR8.2** Changes made by others appear when the page is loaded or reloaded; live updates are not provided. [user-flow assumption]

## Non-Functional Requirements

- **NFR1 — Speed:** With 200 todos on the list, the page shows the whole list within 1 second of opening on the team's internal network, and each create, complete, edit or delete is reflected within 1 second. [Q6]
- **NFR2 — Size:** The list supports at least 200 todos on one page without paging. [Q6]
- **NFR3 — Accessibility:** Every action works by keyboard alone; every field and button has a visible or screen-reader label; status and errors are announced; done state is never shown by colour or strike-through alone (WCAG 2.1 AA basics). [rough-mockups Q5]
- **NFR4 — Network access:** The service is reachable from the team's internal network on a configurable host and port, set by environment variables with documented defaults. There is no sign-in, so anyone who can reach it can change any todo; this is an accepted risk. [Q5][intent-statement]
- **NFR5 — Input safety:** The service checks every request on its side (text length, todo exists, done state), whatever the page does, and refuses request bodies over 10 KB. [corner: client-side rules]
- **NFR6 — Reliability:** No accepted change is lost on a normal restart or a crash after success was reported. [FR6]
- **NFR7 — Observability:** The service logs startup (host, port, data file), every request's method, path, status and duration, and every error with its cause, to standard output. [operation guardrails]
- **NFR8 — Quality:** At least 80% line coverage with Vitest; all tests and lint pass before merge. [team-practices Testing Posture, Code Style]
- **NFR9 — Supported browsers:** Current desktop versions of Chrome, Edge, Firefox and Safari. [rough-mockups Q4]

## Constraints

- TypeScript on Node.js, Vitest for tests, no external database: todos are kept in a local JSON file. [project.md Tech Stack]
- Desktop only; plain look with no brand guidelines. [rough-mockups Q4, Q6]
- Runs locally or on one internal machine; anything merged must start and pass a quick check. [team-practices Deployment]
- One-week target; if it doesn't fit, the date slips rather than scope being cut. [scope-document Q7, Q9]

## Assumptions

- New todos go to the end of the list; there is no manual reordering, because ordering was never asked for. [assumption]
- Completing an already-done todo is treated as success (FR3.2) so a double click never shows an error. [assumption]
- 10 KB is a generous body limit for 200-character text; it exists only to refuse junk. [assumption]
- Text is compared and counted as typed, after trimming outer spaces; no other normalisation. [assumption]
- Time zones and timestamps are not needed because created/completed times are out of scope. [assumption]

## Out of Scope

- Sign-in, user accounts, per-person permissions [intent-statement]
- Due dates, priorities, tags, names on todos [intent-statement][Q1]
- Filtering, reopening, created/completed times [scope-document Q4]
- Measuring daily use in the product [Q1]
- Live updates between open pages [FR8.2]
- Phone or tablet layouts [rough-mockups Q4]
- Paging [Q6]

## Open Questions

- No CI service is named, so where tests and lint run before merge is still open (team-practices evidence). For Delivery Planning.
- How the data file is backed up was not discussed (team-practices evidence). For a later operations stage.
