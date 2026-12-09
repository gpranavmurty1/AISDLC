# Functional Specification — U1 `u1-walking-skeleton`

U1 is the walking skeleton. It implements US1.1 (add a todo), US1.2 (see the shared list) and US1.6 (keep todos across restarts) from `inception/user-stories/stories.md`, as assigned in `inception/units-generation/unit-of-work-story-map.md` and described in `inception/units-generation/unit-of-work.md`. It builds all four building blocks from `inception/domain-design/components.md`, honours contracts C1 (list and create) and C2 in `inception/contract-design/contract-summary.md`, and satisfies the requirements in `inception/requirements-analysis/requirements.md`. Data shape is defined in `entities.md` and decisions in `rules.md`. This file is the source of truth for workflows and state transitions.

## Workflows

### W1 — Startup (US1.6)

1. Read HOST, PORT and TODO_DATA_FILE, using the defaults where unset (BR5.1). An invalid PORT exits with a message.
2. TodoStorage loads the data file:
   - Missing file: use an empty list (BR4.1).
   - Unreadable or invalid file: exit with a non-zero code and a message naming the file and the problem, and leave the file untouched (BR4.2, BR4.4).
   - Leftover `*.tmp-*` files from an interrupted save are ignored and never read as the list (BR4.3).
3. TodoDomain takes the loaded list as its in-memory list.
4. HttpApi starts listening and serves `/api/*` and the page's static files.
5. If listening fails (for example the port is in use), exit with a non-zero code and a message naming the host and port.
6. Log one startup line with host, port and the absolute data file path (BR5.2). When HOST is 127.0.0.1, the line adds "set HOST=0.0.0.0 to share on the network".
7. On SIGINT or SIGTERM, stop accepting requests, let the change in progress finish its save, then exit. Queued changes not yet started get no answer, so none was promised.

### W2 — List todos (US1.2)

1. The browser sends `GET /api/todos`.
2. HttpApi checks the route and method (BR2.3, BR2.4).
3. TodoDomain returns the in-memory list in stored order (BR1.3). Reads don't wait for queued changes.
4. HttpApi answers `200 { todos }` and logs the request (BR5.2).

### W3 — Create a todo (US1.1)

1. The person types text and presses Enter or Add.
2. The page applies the text rule (BR6.2, mirroring BR1.1). On failure it shows the inline message, keeps the text, and sends nothing.
3. The page sends `POST /api/todos { text }` with a 10-second timeout (BR6.4) and ignores repeat presses while waiting.
4. HttpApi checks, in order: body size (BR2.1), then shape (BR2.2) (BR2.3).
5. TodoDomain queues the change (BR3.1). On its turn it applies the text rule (BR1.1), the single owner of that rule, and either refuses with textInvalid or builds the new todo (BR1.2) on a copy of the list, returning `{ next, outcome }`.
6. TodoStorage saves the new list through a temporary file and rename (BR4.3).
7. If the save succeeded, TodoDomain swaps in the new list and HttpApi answers `201 Todo`. If it failed, the old list stays, HttpApi answers `500 SAVE_FAILED`, and the queue moves on (BR3.2).
8. On 201 the page appends the todo, clears and refocuses the field, and announces "Todo added" (BR6.5). On an error it shows the message and keeps the text (BR6.2). On a timeout it reloads the list first (BR6.4).

### W4 — Restart (US1.6)

Stop the process at any point, then repeat W1. Every todo that got a 201 is listed again, with its done state (BR3.2, BR4.3, BR6.6).

## State transitions

### Service

```mermaid
stateDiagram-v2
  [*] --> Starting
  Starting --> Running: config valid and file loaded or absent
  Starting --> Stopped: invalid config or bad data file (exit non-zero)
  Running --> Stopped: process stopped
```

### Change in the queue

```mermaid
stateDiagram-v2
  [*] --> Queued
  Queued --> Applying: its turn
  Applying --> Refused: rule violated (TEXT_INVALID)
  Applying --> Saving: new list built
  Saving --> Committed: save ok (in-memory list replaced)
  Saving --> Failed: save error (old list kept, SAVE_FAILED)
  Refused --> [*]
  Committed --> [*]
  Failed --> [*]
```

### List area on the page

```mermaid
stateDiagram-v2
  [*] --> Loading
  Loading --> Empty: 200 with []
  Loading --> Populated: 200 with todos
  Loading --> LoadError: error or 10 s timeout
  LoadError --> Loading: Try again
  Empty --> Populated: todo added
  Populated --> Loading: add timed out (reload)
  Empty --> Loading: add timed out (reload)
```

Text fallback for the three diagrams:
- Service: Starting goes to Running when the configuration is valid and the file loaded or is absent. Otherwise it goes to Stopped.
- Change: Queued goes to Applying, then to Refused, or to Saving. Saving ends as Committed or Failed.
- List area: Loading goes to Empty, Populated or LoadError. LoadError goes back to Loading on "Try again". Empty becomes Populated when a todo is added. Empty or Populated go back to Loading when an add times out (BR6.4).

## Page parts built in U1

| Part (from `inception/refined-mockups/interaction-spec.md`) | U1 scope |
|---|---|
| Page shell | `lang="en"`, `h1` "Team Todos", `header` and `main`, centred column of about 640 px |
| AddTodoForm | Label "New todo", field and Add button; inline error with `aria-describedby`; "Adding…" while waiting |
| Todo list | `ul aria-label="Todos"`. Each row shows its text. Done rows show a ticked disabled box, crossed-out text and "(done)", read-only (BR6.6) |
| StatusRegion | Visually hidden polite live region ("Todo added") |
| ErrorBanner | Used for a failed load reached through "Try again" |
| Views | Loading, empty and error (BR6.3) |

## Entity relationship view (derived from `entities.md`)

```mermaid
erDiagram
  TODOLIST ||--o{ TODO : contains
  TODO {
    string id
    string text
    boolean done
    string createdAt
  }
  TODOLIST {
    int version
  }
```

## Rules summary (derived from `rules.md`)

- **Text:** trimmed, 1–200 Unicode characters (BR1.1).
- **New todo:** not done, gets a UUID, appended at the end (BR1.2).
- **List:** stored order (BR1.3).
- **Request checks:** HttpApi checks size, then shape; TodoDomain alone checks text. Static files come only from the page folder (BR2.1–BR2.5).
- **Changes:** one at a time, saved before success. A failed save keeps the old list (BR3.1, BR3.2).
- **Startup:** a missing file gives an empty list, and a bad file stops startup (BR4.1, BR4.2, BR4.4).
- **Saves:** temporary file, then rename (BR4.3).
- **Configuration and logs:** environment variables with defaults, plus startup, request and error logs (BR5.1, BR5.2).
- **Page:** plain-text rendering, text kept on errors, three list views, a 10-second timeout, focus and announcements, and done state shown (BR6.1–BR6.6).

## Assumptions & Open Questions

- HOST defaults to 127.0.0.1, so a fresh checkout isn't exposed by accident. The team sets `HOST=0.0.0.0` to open it to the internal network (NFR4), and the README and the startup line say so (W1 step 6). [assumption]
- AC1.6.1 needs a done todo. In U1 the test seeds one through the data file, because U1 has no complete action. [assumption]
- AC1.2.4 (200 todos in 1 second) is checked in NFR Requirements and Build and Test. U1's design keeps listing in memory so it can meet that target. [assumption]
