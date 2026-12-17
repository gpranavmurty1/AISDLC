# Performance Requirements — U2 `u2-change-todos`

Derived from NFR1 and NFR2 in `inception/requirements-analysis/requirements.md`, the workflows W5–W8 in `construction/u2-change-todos/functional-design/functional-spec.md`, and the rules in `construction/u2-change-todos/functional-design/rules.md`. The page's 10-second timeout comes from contract C1 in `inception/contract-design/contract-summary.md`. IDs carry on from U1's, whose requirements stay in force.

| ID | Requirement | Target | How it is checked |
|---|---|---|---|
| NFR1.5 | Complete, edit and delete with 200 todos stored, including the save | Each answers within 200 ms on a developer machine | The Vitest performance test, extended to these three calls |
| NFR1.6 | A completed, edited or deleted todo is reflected on the page | Within 1 second on the team's internal network | Manual check once, before U2 is approved |
| NFR2.5 | Row controls with 200 todos listed | All 200 rows show their controls, with no paging | Page test with 200 todos |

## Timing test stability

NFR1.5 is measured as U1 measures its own calls: one warm-up call, then 20 timed calls, asserting on the median. Each timed delete and complete uses a todo that hasn't been changed yet, so every call really saves.

## Budget and design levers

- Every change writes the whole file once, the same cost as adding a todo in U1.
- Completing a done todo, or saving unchanged text, writes nothing (BR7.1, BR7.2).
- The page updates the one row that changed. It reloads the whole list only when a todo is gone, was completed during an edit, or a request timed out (BR9.4, BR9.9).
