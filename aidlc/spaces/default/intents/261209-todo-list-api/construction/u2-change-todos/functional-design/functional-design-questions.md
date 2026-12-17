# Functional Design — U2 `u2-change-todos` — Questions

Inputs:
- U2 in `inception/units-generation/unit-of-work.md`: complete, edit and delete a todo.
- Its stories US1.3, US1.4 and US1.5 in `inception/user-stories/stories.md`.
- The requirements in `inception/requirements-analysis/requirements.md`.
- The screens in `inception/refined-mockups/`.
- Contracts C1 and C2 in `inception/contract-design/contract-summary.md`.
- U1's functional design and its code, which U2 extends.

The rules, endpoints and screens are already settled. These questions cover three situations on the page that no earlier document describes.

## Q1. [Product] What happens to an unsaved edit when the person starts something else on the page?

The mockups show one row being edited, but not what happens if the person then presses Edit on another row, ticks a todo or deletes one. Some of those actions can reload the list, which would wipe the text they were typing.

A. One edit at a time. While a row is being edited, the other rows' controls are disabled until the person saves or cancels. Adding a new todo still works. Typed text is never lost.
B. Several rows can be edited at once, and open edits are kept when the list reloads
C. Starting anything else cancels the open edit, and the typed text is lost
X. Other (please specify)

[Answer]: A

## Q2. [Product] What should the page do if someone else completed the todo while this person was editing it?

The service refuses the save with "Completed todos can't be edited" (FR4.2). The requirements don't say what the page does next.

A. Show "Completed todos can't be edited" in the banner with the typed text in the message, and reload the list, so the row shows as done. This matches what happens when the todo was deleted (AC1.4.6).
B. Keep the row in edit mode with the message under the field, until the person presses Cancel
X. Other (please specify)

[Answer]: A

## Q3. [Product] If a delete fails because the service can't save, what happens to the confirmation dialog?

The requirements say the row stays as it was and an error is shown (FR7.5). They don't say whether the dialog stays open.

A. The dialog closes, the banner shows "Couldn't delete. Try again.", and focus returns to that row's Delete button
B. The dialog stays open with the error inside it, so the person can press Delete again
X. Other (please specify)

[Answer]: A
