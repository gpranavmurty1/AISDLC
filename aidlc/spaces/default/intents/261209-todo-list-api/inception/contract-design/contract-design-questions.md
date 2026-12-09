# Contract Design — Questions

Inputs: the two Units in `inception/units-generation/unit-of-work.md` (U1 walking skeleton; U2 change todos, which depends on U1), the building blocks in `inception/domain-design/components.md`, and the requirements. The main contract is the HTTP API that the web page calls. U1 provides list and create, and U2 adds complete, edit and delete to the same API. Requirements Analysis review point R-01 left the API's error shapes open, and they are settled here.

## Q1. [Architect] What should the todo endpoints look like?

A. JSON over HTTP under `/api/todos`:
   - `GET /api/todos` lists todos.
   - `POST /api/todos` creates a todo.
   - `POST /api/todos/{id}/complete` completes a todo.
   - `PATCH /api/todos/{id}` with `{ text }` edits a todo.
   - `DELETE /api/todos/{id}` deletes a todo.

   Completing is its own action because it can't be undone.
B. One general `PATCH /api/todos/{id}` that takes `{ text?, done? }` for both edit and complete
X. Other (please specify)

[Answer]: A

## Q2. [Architect] What should errors look like?

A. Every error returns `{ "error": { "code": "...", "message": "..." } }`, with a fixed code and HTTP status:

   | Code | Status | Meaning |
   |---|---|---|
   | `TEXT_INVALID` | 400 | Empty text or text over 200 characters |
   | `BAD_REQUEST` | 400 | Malformed body |
   | `NOT_FOUND` | 404 | Unknown todo id |
   | `TODO_DONE` | 409 | Editing a done todo |
   | `BODY_TOO_LARGE` | 413 | Request body over 10 KB |
   | `SAVE_FAILED` | 500 | The change could not be saved |

   The page shows `message` and decides what to do from `code`.
B. Plain text error messages with HTTP status codes only
X. Other (please specify)

[Answer]: A

## Q3. [Architect] How should the API handle versions and changes?

A. No version in the path. The page and the API ship together from one process. Changes are additive only (new fields are ignored by older code), and a breaking change updates both sides in the same commit.
B. Put a version in the path (`/api/v1/...`) from the start
X. Other (please specify)

[Answer]: A

## Q4. [Architect] What happens when a request is slow or fails?

A. The page waits up to 10 seconds, then shows the matching error. There are no automatic retries; the person retries with the same button or "Try again".
B. The page retries once automatically before showing an error
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- The JSON API lives under `/api/todos` (Q1):
  - U1 provides `GET` (list) and `POST` (create).
  - U2 adds `POST /{id}/complete`, `PATCH /{id}` with `{ text }`, and `DELETE /{id}`.
  - Completing is its own one-way action.
- Every error is `{ "error": { "code", "message" } }`. The codes are `TEXT_INVALID` and `BAD_REQUEST` (400), `NOT_FOUND` (404), `TODO_DONE` (409), `BODY_TOO_LARGE` (413) and `SAVE_FAILED` (500). The page shows `message` and acts on `code` (Q2)
- There is no version in the path. The page and API ship together, changes are additive only, and a breaking change updates both sides in one commit (Q3)
- The page waits up to 10 seconds, then shows the error. There are no automatic retries; the person retries (Q4)

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
