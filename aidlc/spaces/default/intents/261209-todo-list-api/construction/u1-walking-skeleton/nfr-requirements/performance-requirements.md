# Performance Requirements — U1 `u1-walking-skeleton`

Derived from NFR1 and NFR2 in `inception/requirements-analysis/requirements.md`, the workflows in `construction/u1-walking-skeleton/functional-design/functional-spec.md`, and the rules in `construction/u1-walking-skeleton/functional-design/rules.md` (BR1.3, BR3.1). The page's 10-second timeout comes from contract C1 in `inception/contract-design/contract-summary.md`.

| ID | Requirement | Target | How it is checked |
|---|---|---|---|
| NFR1.1 | `GET /api/todos` with 200 todos stored | Answers within 200 ms on a developer machine | Vitest API test seeds 200 todos and measures the call [Q4] |
| NFR1.2 | `POST /api/todos` with 200 todos stored, including the save | Answers within 200 ms on a developer machine | Same Vitest test [Q4] |
| NFR1.3 | Page shows the whole list of 200 todos after opening | Within 1 second on the team's internal network | Manual check once in the skeleton checkpoint [Q4] |
| NFR1.4 | A new todo appears on the page after pressing Add | Within 1 second | Manual check together with NFR1.3 |
| NFR2.1 | List size | At least 200 todos on one page, with no paging | Vitest test with 200 todos; page renders them all |

## Timing test stability

To keep NFR1.1 and NFR1.2 from flaking, the test warms up with one call, then times 20 calls and asserts on the median (at most 200 ms). It runs in its own Vitest file inside `npm run verify`. A failure is real: the median has about 20 times headroom on a normal machine.

## Budget and design levers

- Reads come from memory and never wait for the change queue (BR1.3), so listing cost does not depend on disk speed.
- A save writes the whole file. At 200 todos of at most 200 characters, the file is about 60 KB, so one write and rename stays well inside 200 ms.
- The page sends no extra requests per row and renders the list in one pass.
- Resource limits: one Node.js process using under 100 MB of memory at 200 todos. This is checked informally; it is not a test gate.
