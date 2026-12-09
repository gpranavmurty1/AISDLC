# Components — Team Todo List

The logical building blocks we write code for. Sources: the requirements (`inception/requirements-analysis/requirements.md`), the user stories (`inception/user-stories/stories.md`), the refined mockups (`inception/refined-mockups/`), and the answers in `domain-design-questions.md` (Q1–Q4). How these blocks are grouped and deployed is decided in Units Generation. Data types and validation detail belong to Functional Design.

## Catalogue

```yaml
components:
  - name: WebUi
    summary: The one desktop page where people add, see, complete, edit and delete todos.
    behaviour: >
      Renders the screens and states in mockups.md (populated, empty, loading, error, editing,
      delete confirmation, failure banners). Talks to the service only through HttpApi. Shows todo
      text as plain text, never as markup. Mirrors the 1–200 character rule for quick feedback,
      but the service's answer is final. Keeps the person's typed text when a request fails.
      Reloads the whole list when the service says a todo no longer exists. Ignores repeat clicks
      while a request is in flight. Manages focus and screen-reader announcements as
      interaction-spec.md specifies.
    responsibilities:
      - Page screens, states and transitions (FR7)
      - Keyboard and screen-reader behaviour (NFR3)
      - Showing service errors next to the field or in the banner
    depends_on:
      - component: HttpApi
        interaction: Loads the list and sends create, complete, edit and delete requests
        style: sync
    dependents: []
    external_dependencies:
      - name: Desktop web browser
        kind: other
        purpose: Runs the page (current Chrome, Edge, Firefox, Safari; NFR9)
    entities: []

  - name: HttpApi
    summary: The service's front door; turns HTTP requests into domain calls and serves the page's files.
    behaviour: >
      Exposes list, create, complete, edit and delete over HTTP. Refuses request bodies over
      10 KB and malformed bodies before the domain sees them. Maps domain outcomes to
      consistent HTTP statuses and error shapes (refused text, not found, done todo not
      editable, save failed). Serves WebUi's static files from the same address. Logs every
      request's method, path, status and duration, and every error with its cause, to standard
      output. Reads host and port from environment variables with documented defaults. There is
      no sign-in (accepted risk, NFR4).
    responsibilities:
      - Routes and request parsing
      - Body size limit and request shape checks (NFR5)
      - Error-shape mapping
      - Static file serving for WebUi
      - Request and error logging (NFR7)
      - Host and port configuration (NFR4)
    depends_on:
      - component: TodoDomain
        interaction: Runs every todo operation and receives its outcome
        style: sync
    dependents:
      - component: WebUi
        interaction: All data access from the page
    external_dependencies: []
    entities: []

  - name: TodoDomain
    summary: Owns the Todo and every rule about it, and applies changes one at a time.
    behaviour: >
      Text is trimmed and must be 1–200 characters. A new todo is not done, gets a unique id
      and goes to the end of the list. Completing is one-way, and completing a done todo is a
      no-op success. Done todos cannot be edited, but can be deleted. Unknown ids are refused as
      not found. Changes are queued and applied one at a time in arrival order (last change
      wins). Each change is applied to a copy of the in-memory list and saved through
      TodoStorage. Only after the save succeeds does the copy replace the current list and
      success return. If the save fails, the current list is kept and the change is refused. The
      domain checks every rule itself, whatever the page did.
    responsibilities:
      - Todo creation, completion, edit and delete rules (FR1–FR5)
      - Text length and trimming rule (FR1.1, FR4.1)
      - One-at-a-time change ordering (FR8.1)
      - Save-before-success (FR6.1, FR6.5, NFR6)
      - Holding the current list in memory for fast listing (NFR1, NFR2)
    depends_on:
      - component: TodoStorage
        interaction: Loads the list at startup and saves the whole list after each change
        style: sync
    dependents:
      - component: HttpApi
        interaction: Every todo operation
    external_dependencies: []
    entities:
      - name: Todo
        identifier: id
        attributes: [id, text, done, createdAt]

  - name: TodoStorage
    summary: Loads and saves the todo list as a local JSON file, safely.
    behaviour: >
      On first run with no file, loads an empty list. If the file exists but is not a valid
      todo list, refuses to start, naming the file and the problem, and never overwrites it.
      Saves by writing a temporary file in the same folder and renaming it over the old one, so
      a crash mid-save keeps the previous good file. Reports save failures (for example disk
      full) to the caller instead of hiding them. The data file path is read from configuration
      with a documented default. Knows nothing about todo rules; stores what it is given.
    responsibilities:
      - Load at startup, including first run and an unreadable file (FR6.3, FR6.4)
      - Safe whole-file save (FR6.2)
      - Surfacing save errors (FR6.5)
    depends_on: []
    dependents:
      - component: TodoDomain
        interaction: Load and save of the list
    external_dependencies:
      - name: Local JSON data file
        kind: other
        purpose: Keeps todos across restarts (no external database, per project rules)
    entities: []
```

## Component Diagram

```mermaid
graph LR
  WebUi -->|"list, create, complete, edit, delete (HTTP)"| HttpApi
  HttpApi -->|"todo operations"| TodoDomain
  TodoDomain -->|"load, save whole list"| TodoStorage
  TodoStorage -.->|"reads and writes"| DataFile[(Local JSON file)]
```

Text fallback: WebUi calls HttpApi; HttpApi calls TodoDomain; TodoDomain calls TodoStorage; TodoStorage reads and writes the local JSON file.

## Component Summary

| Component | Purpose | Depends On | Dependents | Entities Owned |
|---|---|---|---|---|
| WebUi | The one desktop page | HttpApi | — | — |
| HttpApi | HTTP front door, checks, errors, logging, page files | TodoDomain | WebUi | — |
| TodoDomain | Todo rules and one-at-a-time changes | TodoStorage | HttpApi | Todo |
| TodoStorage | Safe load and save of the JSON file | — | TodoDomain | — |

## Entity Ownership

| Entity | Owning Component | Identifier | Attributes | References |
|---|---|---|---|---|
| Todo | TodoDomain | id | id, text, done, createdAt | — |

## External Dependencies

| Component | Dependency | Kind | Purpose |
|---|---|---|---|
| WebUi | Desktop web browser | other | Runs the page (NFR9) |
| TodoStorage | Local JSON data file | other | Keeps todos across restarts |

## Rationale

| Component | Why it is a separate block |
|---|---|
| WebUi | Runs in the browser, not in the service; changes for look-and-feel reasons; tested differently (DOM and accessibility) [Q3] |
| HttpApi | Distinct concern: transport, size limits, error shapes, logging and file serving. Keeps HTTP detail out of the rules [Q1][Q4] |
| TodoDomain | The business rules and the only owner of Todo; changes when product rules change; unit-testable without HTTP or disk [Q1][Q2] |
| TodoStorage | Distinct failure modes (disk, crash, bad file); can be swapped or tested with a temporary folder [Q1] |

**Alternatives Rejected:** two blocks (API with rules, plus storage) and a single block were considered at Q1. See ADR-001 in `decisions.md`.

## Assumptions & Open Questions

- The whole list is saved on every change. At about 200 todos the file is small, so this is simpler than partial updates. [assumption]
- `createdAt` is kept so creation order survives any future change to how the list is stored. [assumption]
