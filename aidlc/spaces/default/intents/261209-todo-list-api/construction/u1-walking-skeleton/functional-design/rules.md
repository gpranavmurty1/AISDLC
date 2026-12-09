# Business Rules — U1 `u1-walking-skeleton`

Sources:
- The requirements in `inception/requirements-analysis/requirements.md` (FR and NFR IDs).
- U1's stories in `inception/user-stories/stories.md`.
- Contracts C1 and C2 in `inception/contract-design/contract-summary.md`.
- The answers in `functional-design-questions.md`.

```yaml
rules:
  - id: BR1.1
    statement: Todo text is trimmed and must be 1 to 200 Unicode characters.
    category: validation
    applies_to: Todo.text on create (and edit in U2)
    trigger: Create request
    logic: >
      Remove leading and trailing whitespace. IF the result is empty THEN refuse with "A todo needs
      some text". IF it has more than 200 code points THEN refuse with "Too long: 200 characters at
      most (N now)". OTHERWISE accept the trimmed text.
    violation: TEXT_INVALID, 400; nothing stored
    source: FR1.1, FR1.2

  - id: BR1.2
    statement: A new todo is not done, gets a new UUID and creation time, and goes at the end.
    category: policy
    applies_to: Todo creation
    trigger: Create accepted by BR1.1
    logic: Build Todo{id=new UUID, text, done=false, createdAt=now UTC}; append to the list.
    violation: n/a
    source: FR1.3

  - id: BR1.3
    statement: Listing returns every todo in stored order; an empty list is not an error.
    category: policy
    applies_to: List request
    trigger: GET /api/todos
    logic: Return the in-memory list as { todos }; [] when empty. Reads do not wait for the change queue.
    violation: n/a
    source: FR2.1, FR2.2, FR8.2, NFR1, NFR2

  - id: BR2.1
    statement: Request bodies over 10 KB are refused before parsing.
    category: validation
    applies_to: Every request with a body
    trigger: Request received
    logic: IF the body exceeds 10,240 bytes THEN stop reading and refuse.
    violation: BODY_TOO_LARGE, 413
    source: NFR5

  - id: BR2.2
    statement: Malformed bodies and a missing or non-string text are refused.
    category: validation
    applies_to: Create request
    trigger: Body passed BR2.1
    logic: IF the body is not valid JSON, not an object, or text is missing or not a string THEN refuse.
    violation: BAD_REQUEST, 400
    source: NFR5

  - id: BR2.3
    statement: Request checks run in a fixed order.
    category: policy
    applies_to: Every API request
    trigger: Request received
    logic: >
      HttpApi checks route and method, then BR2.1 size, then BR2.2 shape, and nothing else. TodoDomain
      is the single owner of the text rule (BR1.1) and returns C2's textInvalid outcome. Inside the
      domain, an operation on an existing todo checks in this order: the todo exists (notFound), then
      it is not done (todoDone, where the operation forbids done todos), then the text rule
      (textInvalid). So a PATCH with bad text on an unknown id answers 404, and on a done todo 409.
    violation: The first failing check decides the error
    source: NFR5, Contract Design R-03, Functional Design review 1 (Major)

  - id: BR2.4
    statement: Unknown API routes and wrong methods answer in the error shape.
    category: policy
    applies_to: Requests under /api
    trigger: No matching route or method
    logic: >
      Unknown path gives NOT_FOUND 404; known path with an unsupported method gives 405 with code
      BAD_REQUEST and an Allow header. U1 adds the 405 response to C1 for every /api path as an
      additive change (no new error code). Paths outside /api are served only from the page folder
      (BR2.5).
    violation: As stated
    source: NFR5, Contract Design R-03

  - id: BR2.5
    statement: Static page files are served only from the page folder; /api is reserved.
    category: constraint
    applies_to: Requests outside /api
    trigger: GET for a non-/api path
    logic: >
      Serve "/" as index.html and other paths from the built page folder only. Decode the path,
      resolve it inside that folder, and refuse with 404 any path that resolves outside it (".." or
      encoded variants) or doesn't exist. Only GET and HEAD are allowed. A path starting with /api
      never falls through to static files.
    violation: 404 plain response
    source: NFR5, ADR-004

  - id: BR3.1
    statement: Changes are applied one at a time in arrival order; the last change wins.
    category: constraint
    applies_to: Every change (create in U1; complete, edit, delete in U2)
    trigger: A change is submitted
    logic: >
      Queue the change. When its turn comes, run it on a copy of the current list. Refining C2
      additively (U1 owns C2), the change function's type is
      `(list: Todo[]) => ChangeResult`, where ChangeResult is either `{ refused: Outcome }`
      (notFound, todoDone or textInvalid; nothing saved) or `{ next: Todo[], outcome: Outcome }`
      (outcome is ok). The queue saves `next` and resolves with `outcome`, or with saveFailed.
      `enqueue` still returns `Promise<Outcome>`, so HttpApi's mapping is unchanged. Only one
      change runs at a time.
    violation: n/a
    source: FR8.1, ADR-002, Functional Design review 1 (Major)

  - id: BR3.2
    statement: Success is reported only after the new list is saved; a failed save keeps the old list.
    category: constraint
    applies_to: Every change
    trigger: A change produced a new list
    logic: >
      Save the new list. IF the save succeeds THEN replace the in-memory list and report success.
      IF it fails THEN keep the previous list, log the cause, report SAVE_FAILED, and continue with
      the next queued change.
    violation: SAVE_FAILED, 500
    source: FR6.1, FR6.5, NFR6

  - id: BR4.1
    statement: With no data file, the service starts with an empty list.
    category: policy
    applies_to: Startup
    trigger: Data file does not exist
    logic: Start with { version 1, todos [] }; the file is created on the first save. Create the folder if missing.
    violation: n/a
    source: FR6.3

  - id: BR4.2
    statement: An unreadable or invalid data file stops startup without touching the file.
    category: constraint
    applies_to: Startup
    trigger: Data file exists
    logic: IF it can't be read, isn't JSON, or fails BR4.4 THEN exit with a non-zero code and a message naming the file and the problem; never write to it.
    violation: Service does not start
    source: FR6.4

  - id: BR4.3
    statement: Saves write a temporary file in the same folder and rename it over the data file.
    category: constraint
    applies_to: Every save
    trigger: BR3.2 save
    logic: Write the whole list to "<file>.tmp-<random>", flush it to disk, rename over "<file>", then flush the folder (best effort where the platform allows). On error, remove the temp file and report the failure.
    violation: Save failure reported to BR3.2
    source: FR6.2, ADR-003

  - id: BR4.4
    statement: A valid data file is a version-1 list of valid todos with unique ids.
    category: validation
    applies_to: Loading the data file
    trigger: Startup
    logic: version equals 1; todos is an array; each item has a UUID id, text meeting BR1.1, boolean done, ISO createdAt; ids unique.
    violation: Handled by BR4.2
    source: FR6.4

  - id: BR5.1
    statement: Host, port and data file come from environment variables with documented defaults.
    category: policy
    applies_to: Startup
    trigger: Service starts
    logic: HOST (default 127.0.0.1), PORT (default 3000), TODO_DATA_FILE (default ./data/todos.json). IF PORT is not an integer 1-65535 THEN exit with a message.
    violation: Service does not start
    source: NFR4

  - id: BR5.2
    statement: The service logs startup, every request and every error to standard output.
    category: policy
    applies_to: Whole service
    trigger: Startup, each response, each error
    logic: Startup line has host, port, data file. Request line has method, path, status, duration in ms. Error line has the cause. Todo text is never logged.
    violation: n/a
    source: NFR7

  - id: BR6.1
    statement: The page shows todo text as plain text only.
    category: constraint
    applies_to: WebUi rendering
    trigger: Showing any todo
    logic: Insert text as text content, never as markup.
    violation: n/a
    source: FR7.9

  - id: BR6.2
    statement: The page mirrors BR1.1 for quick feedback and keeps typed text on any refusal or failure.
    category: validation
    applies_to: AddTodoForm
    trigger: Add pressed
    logic: Apply BR1.1 in the page; on failure, or on a service refusal or SAVE_FAILED, show the message under the field, announce it, keep the text, and leave Add enabled. The service's answer is final.
    violation: Inline error
    source: FR7.5, FR7.7

  - id: BR6.3
    statement: Loading, empty and error are three distinct list views.
    category: policy
    applies_to: List area
    trigger: Page load or "Try again"
    logic: Show "Loading todos..." while waiting; "No todos yet. Add the first one above." when empty; "Couldn't reach the todo list." with Try again on failure. The add form is disabled while loading or after a load error, and focus goes to "New todo" once the list has loaded.
    violation: n/a
    source: FR7.4, FR2.2

  - id: BR6.4
    statement: Requests time out after 10 seconds; an add timeout reloads the list before showing the error.
    category: policy
    applies_to: WebUi requests
    trigger: No answer within 10 s
    logic: Abort the request. For add, reload the list, then show "Couldn't save. Your text is still here; try again." with the text kept. For list, show the error view. No automatic retry.
    violation: n/a
    source: Contract Design Q4, R-02; [Q3]

  - id: BR6.5
    statement: After a successful add, the field clears, keeps focus, and "Todo added" is announced.
    category: policy
    applies_to: AddTodoForm
    trigger: Create succeeded
    logic: Append the returned todo to the shown list, clear the field, keep focus there, and announce "Todo added" in the polite status region.
    violation: n/a
    source: FR7.8, NFR3

  - id: BR6.6
    statement: The page shows each todo's done state, read-only in U1.
    category: policy
    applies_to: Todo rows
    trigger: Rendering the list
    logic: A done todo shows a ticked, disabled box, crossed-out text and the word "(done)". In U1 there are no row controls; U2 adds them.
    violation: n/a
    source: FR7.2, Units Generation R-01
```

## Rules Summary

| Rule | Short statement | Source |
|---|---|---|
| BR1.1 | Trim; 1–200 Unicode characters | FR1.1, FR1.2 |
| BR1.2 | New todo: not done, UUID, appended | FR1.3 |
| BR1.3 | List all in stored order | FR2.1, FR2.2 |
| BR2.1 | Body over 10 KB refused (413) | NFR5 |
| BR2.2 | Malformed or missing text (400) | NFR5 |
| BR2.3 | Fixed order of checks; domain owns text rule | NFR5 |
| BR2.4 | Unknown route 404, wrong method 405 | NFR5 |
| BR2.5 | Static files only from the page folder | NFR5 |
| BR3.1 | One change at a time; last wins | FR8.1 |
| BR3.2 | Save before success; failed save keeps old list | FR6.1, FR6.5 |
| BR4.1 | No file: empty list | FR6.3 |
| BR4.2 | Bad file: refuse to start, don't touch | FR6.4 |
| BR4.3 | Temp file then rename | FR6.2 |
| BR4.4 | Valid file format | FR6.4 |
| BR5.1 | HOST, PORT, TODO_DATA_FILE settings | NFR4 |
| BR5.2 | Startup, request, error logs | NFR7 |
| BR6.1 | Plain-text rendering | FR7.9 |
| BR6.2 | Page mirrors text rule; keeps text | FR7.5, FR7.7 |
| BR6.3 | Loading, empty, error views | FR7.4 |
| BR6.4 | 10 s timeout; add timeout reloads list | Contract R-02 |
| BR6.5 | Focus and announcement after add | FR7.8 |
| BR6.6 | Done state shown read-only | FR7.2 |
