# Contract Summary — Team Todo List

The contracts the two Units must honour. Sources:
- The Units and their single dependency edge (U2 depends on U1) in `inception/units-generation/unit-of-work.md` and `inception/units-generation/unit-of-work-dependency.md`.
- The Todo entity and building blocks in `inception/domain-design/components.md`.
- The rules in `inception/requirements-analysis/requirements.md`.
- The answers in `contract-design-questions.md` (Q1–Q4).

## Contracts

| # | Provider Unit | Consumer | Mechanism | Owner |
|---|---|---|---|---|
| C1 | U1 `u1-walking-skeleton` (list, create); U2 `u2-change-todos` adds complete, edit, delete | External: the web page in people's browsers, and any client on the internal network (NFR4, no sign-in) | Synchronous JSON over HTTP | U1 owns the spec; U2 extends it additively |
| C2 | U1 `u1-walking-skeleton` | U2 `u2-change-todos` | Shared TypeScript model: the Todo type, domain outcomes and the change queue, used in-process | U1 |

## C1 — Todo HTTP API

```yaml
openapi: 3.0.3
info:
  title: Team Todo List API
  version: "1"
  description: >
    Shared team todo list. No sign-in (accepted risk, NFR4). Served from the same host and
    port as the web page (ADR-004). Request bodies over 10 KB are refused (NFR5). Every change
    is saved before success is returned (FR6.1); changes are applied one at a time, last wins
    (FR8.1).
paths:
  /api/todos:
    get:
      summary: List every todo in creation order (FR2.1, FR2.2)
      x-unit: u1-walking-skeleton
      responses:
        "200":
          description: The whole list; an empty list is []
          content:
            application/json:
              schema:
                type: object
                required: [todos]
                properties:
                  todos:
                    type: array
                    items: { $ref: "#/components/schemas/Todo" }
    post:
      summary: Create a todo at the end of the list (FR1)
      x-unit: u1-walking-skeleton
      requestBody:
        required: true
        content:
          application/json:
            schema: { $ref: "#/components/schemas/TextInput" }
      responses:
        "201":
          description: Created and saved
          content:
            application/json:
              schema: { $ref: "#/components/schemas/Todo" }
        "400": { $ref: "#/components/responses/TextInvalidOrBadRequest" }
        "413": { $ref: "#/components/responses/BodyTooLarge" }
        "500": { $ref: "#/components/responses/SaveFailed" }
  /api/todos/{id}/complete:
    post:
      summary: Mark a todo done; one-way; completing a done todo succeeds unchanged (FR3)
      x-unit: u2-change-todos
      parameters: [{ $ref: "#/components/parameters/TodoId" }]
      responses:
        "200":
          description: The todo, now done
          content:
            application/json:
              schema: { $ref: "#/components/schemas/Todo" }
        "404": { $ref: "#/components/responses/NotFound" }
        "500": { $ref: "#/components/responses/SaveFailed" }
  /api/todos/{id}:
    patch:
      summary: Replace a not-done todo's text (FR4)
      x-unit: u2-change-todos
      parameters: [{ $ref: "#/components/parameters/TodoId" }]
      requestBody:
        required: true
        content:
          application/json:
            schema: { $ref: "#/components/schemas/TextInput" }
      responses:
        "200":
          description: The updated todo
          content:
            application/json:
              schema: { $ref: "#/components/schemas/Todo" }
        "400": { $ref: "#/components/responses/TextInvalidOrBadRequest" }
        "404": { $ref: "#/components/responses/NotFound" }
        "409": { $ref: "#/components/responses/TodoDone" }
        "413": { $ref: "#/components/responses/BodyTooLarge" }
        "500": { $ref: "#/components/responses/SaveFailed" }
    delete:
      summary: Delete a todo, done or not (FR5)
      x-unit: u2-change-todos
      parameters: [{ $ref: "#/components/parameters/TodoId" }]
      responses:
        "204": { description: Deleted and saved }
        "404": { $ref: "#/components/responses/NotFound" }
        "500": { $ref: "#/components/responses/SaveFailed" }
components:
  parameters:
    TodoId:
      name: id
      in: path
      required: true
      schema: { type: string }
  schemas:
    Todo:
      type: object
      required: [id, text, done, createdAt]
      properties:
        id: { type: string, description: Unique, assigned by the service }
        text: { type: string, minLength: 1, maxLength: 200, description: Trimmed; shown as plain text }
        done: { type: boolean }
        createdAt: { type: string, format: date-time, description: Informational; list order is creation order }
    TextInput:
      type: object
      required: [text]
      properties:
        text: { type: string, description: Trimmed by the service; must be 1-200 characters after trimming }
    Error:
      type: object
      required: [error]
      properties:
        error:
          type: object
          required: [code, message]
          properties:
            code:
              type: string
              enum: [TEXT_INVALID, BAD_REQUEST, NOT_FOUND, TODO_DONE, BODY_TOO_LARGE, SAVE_FAILED]
            message: { type: string, description: Human-readable, safe to show on the page }
  responses:
    TextInvalidOrBadRequest:
      description: TEXT_INVALID (empty, only spaces, or over 200 characters) or BAD_REQUEST (malformed body)
      content: { application/json: { schema: { $ref: "#/components/schemas/Error" } } }
    NotFound:
      description: NOT_FOUND - no todo with this id
      content: { application/json: { schema: { $ref: "#/components/schemas/Error" } } }
    TodoDone:
      description: TODO_DONE - completed todos can't be edited
      content: { application/json: { schema: { $ref: "#/components/schemas/Error" } } }
    BodyTooLarge:
      description: BODY_TOO_LARGE - request body over 10 KB
      content: { application/json: { schema: { $ref: "#/components/schemas/Error" } } }
    SaveFailed:
      description: SAVE_FAILED - the change could not be saved; the previous list is kept (FR6.5)
      content: { application/json: { schema: { $ref: "#/components/schemas/Error" } } }
```

**Behaviour at this boundary** [Q4]:
- The page waits up to 10 seconds for an answer. After that, it shows the error for that action: an inline message for add and edit, a banner for complete and delete, and the error view for list.
- Nothing is retried automatically. The person retries with the same button or "Try again".
- On `NOT_FOUND`, the page shows "This todo no longer exists" and reloads the list (FR7.6).
- Unknown fields in a response are ignored by the page.

## C2 — Shared domain model (U1 to U2)

U2 runs its operations through U1's Todo domain and change queue (ADR-002). It does not change how U1 saves or loads.

```yaml
shared-schema: TodoDomain (TypeScript, in-process)
owner: u1-walking-skeleton
types:
  Todo: { id: string, text: string, done: boolean, createdAt: string }
  Outcome:
    - ok: { todo?: Todo }
    - textInvalid: { message: string }
    - notFound: {}
    - todoDone: {}
    - saveFailed: { cause: string }
operations:
  provided_by_u1:
    - list(): Todo[]
    - create(text): Outcome
    - enqueue(change: (list: Todo[]) => Outcome): Promise<Outcome>   # runs one change at a time; saves before resolving
  added_by_u2:
    - complete(id): Outcome
    - edit(id, text): Outcome
    - remove(id): Outcome
rules:
  - A failed save rejects only that change with saveFailed; the queue continues with the next change.
  - List order is array order, which is creation order; createdAt is informational.
  - HttpApi maps Outcome to C1's error codes; it never reaches TodoStorage directly.
```

## Contract ownership rules

- U1 owns C1 and C2. U2 adds paths and operations only, and never changes the meaning of U1's.
- Changes are additive. New fields and new paths are allowed, and consumers ignore unknown fields [Q3].
- A breaking change updates the page, the API and the tests in the same commit, because they ship together from one process. There is no version in the path [Q3].
- Error `code` values are stable. `message` wording may change.

## Open questions

| Contract | Question | Blocks |
|---|---|---|
| — | None. | — |
