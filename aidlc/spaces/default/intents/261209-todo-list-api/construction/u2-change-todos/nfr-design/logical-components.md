# Logical Components — U2 `u2-change-todos`

U2 adds no component. This file shows what changes in each of U1's, following `construction/u2-change-todos/functional-design/functional-spec.md` and contract C2 in `inception/contract-design/contract-summary.md`.

| Component | What changes for U2 | Patterns applied | Failure domain |
|---|---|---|---|
| TodoDomain (`src/domain/`) | `ChangeResult` gains `unchanged`, and the queue step handles it. New operations: complete, edit and remove. | Checks on the change's turn (NFR2.6, NFR5.12), no save when nothing changes (NFR6.10) | One change |
| HttpApi (`src/api/`) | The router matches addresses that hold an id, where it now matches whole paths only. `TodoOperations` includes the new operations. The body reader can also check the size alone. A 204 answer has no body. | Origin check in one place (NFR5.9), id handling (NFR5.10), body limit (NFR5.11), logging (NFR7.6, NFR7.7) | One request |
| WebUi request code (`src/web/api.ts`) | Requests take an address, where it is now fixed to `/api/todos`. A 204 is accepted without parsing a body. A refusal carries the error code, so the page can tell "gone" from "done" from "text refused". | — | One browser tab |
| WebUi page (`src/web/`) | Row controls, edit mode, delete dialog and banner. The open edit and the ids of running changes are kept apart from the rows. | Keeping typed text (NFR6.11), plain text only (NFR5.13), focus (NFR3.3) | One browser tab |
| TodoStorage, logger, entry point | Nothing | — | — |
| Checks (`scripts/`) | The restart check also completes, edits and deletes. | NFR6.8 | — |

The dependency direction stays as in U1: the page talks to HttpApi over HTTP, HttpApi calls TodoDomain, and TodoDomain calls TodoStorage.

## Page design for accessibility (NFR3.2, NFR3.3)

- **Dialog:** one `<dialog>` in the page, opened with `showModal()`, titled through `aria-labelledby`, with focus moved to Cancel. While a delete is running, the page stops Escape both at the key press and at the dialog's `cancel` event, because browsers differ in which one closes it. If a browser closes the dialog anyway, the answer is still applied, since the request doesn't depend on the dialog being open.
- **Banner:** one `role="alert"` region above the list, always present in the page and filled when needed, so screen readers announce it.
- **Messages under the edit field:** linked with `aria-describedby` and announced in the polite status region, as U1 does for "New todo".
- **Focus:** each action names where focus goes next, and nothing else moves it. Loading the list no longer moves focus by itself; the caller decides:

| After | Focus goes to |
|---|---|
| First load, or "Try again" with no edit open | "New todo", as in U1 |
| A reload that opens an edit again | The edit field, unless the person is using "New todo" |
| An add that timed out, with no edit open | "New todo" |
| A reload caused by a complete, edit or delete | "New todo" |
| A reload that fails | "Try again" |
| Any other action | As BR9.2 and BR9.6–BR9.8 say |

"The person is using 'New todo'" means that field had focus when the reload began. During a reload the field is disabled and loses focus, so the page notes it beforehand.

## Cross-cutting design for inherited requirements

- **NFR8.2 (coverage and merge gate):** no change to the 80% threshold or the order of `npm run verify`. U2's tests join the existing files for each layer.
- **NFR9.2 (browsers):** `<dialog>` with `showModal()` is in every supported browser, so there is no fallback. Edit mode uses a plain text field and buttons.
- **Limits of the page tests:** `happy-dom` may not keep focus inside a modal dialog or close it on Escape as browsers do. Page tests cover what the page's own code does; the manual keyboard pass covers the rest.

## Blast radius

- A failed save affects one change. Reads and other changes carry on.
- A fault in a U2 handler answers 500 for that request, and the service stays up (U1's top-level catch).
- Shared resources are unchanged: the data file, its lock and their folder.
