# Tech Stack Decisions — U2 `u2-change-todos`

U2 extends U1's service and page, so it uses the same stack and adds no dependency. The design is in `construction/u2-change-todos/functional-design/functional-spec.md` and `construction/u2-change-todos/functional-design/rules.md`, the quality targets come from `inception/requirements-analysis/requirements.md`, and the API shape from `inception/contract-design/contract-summary.md`.

| Area | Choice | Why | Alternatives rejected |
|---|---|---|---|
| Runtime, language, HTTP, storage, tests, lint | As in U1: Node.js 22.13 or later, strict TypeScript, `node:http`, a JSON file, Vitest, ESLint and Prettier | One service, one process | — |
| Delete dialog | The browser's own `<dialog>` element, opened as a modal | Every supported browser has it. It keeps focus inside, makes the page behind it inactive and handles Escape | A dialog built from `div`s (focus and Escape handling to write and test); `window.confirm` (can't put focus on Cancel or match the mockup) |
| Page rendering | Plain DOM code, as in U1 | One open edit and one dialog don't need more | A UI framework |

`happy-dom` may not support everything a modal `<dialog>` does. Where a page test can't show a behaviour, such as focus staying inside the dialog, the check moves to the manual keyboard pass (NFR3.2), and the test plan says so.

## Other Inherited Requirements for U2

| ID | Requirement | Check |
|---|---|---|
| NFR3.2 | U2's controls meet the accessibility checklist items that apply to them (`inception/refined-mockups/accessibility-checklist.md`): every action by keyboard alone, controls that name their todo, the done state in words, announced results and errors, and the dialog's focus rules | Page tests for labels, focus and announcements; a manual keyboard and screen reader pass before U2 is approved |
| NFR3.3 | Focus is never lost. After each action it goes where BR9.2 and BR9.6–BR9.9 say. When a reload reopens an edit (BR9.5), focus goes to that edit field, unless the person is using the "New todo" field. If the reload fails, focus goes to "Try again". | Page tests that check the focused element in each case |
| NFR8.2 | Line coverage stays at 80% or more with U2's code in it; tests and lint pass before merge | `npm run verify` |
| NFR9.2 | The row controls, edit mode and dialog work in current desktop Chrome, Edge, Firefox and Safari | Manual check in the browsers the team uses, before U2 is approved |
