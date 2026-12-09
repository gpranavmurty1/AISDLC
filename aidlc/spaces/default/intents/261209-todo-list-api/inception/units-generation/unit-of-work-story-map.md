# Unit-to-Story Map

Each user story from `inception/user-stories/stories.md` is mapped to the Unit that builds it. Both Units are kind `service`, so every story is reached through the page and the API built in its own Unit.

| Story | Unit ID | Directory | Notes |
|---|---|---|---|
| US1.1 Add a todo | U1 | u1-walking-skeleton | AddTodoForm, create endpoint, text rule, safe save |
| US1.2 See the shared list | U1 | u1-walking-skeleton | List view; empty, loading and error views; list endpoint |
| US1.3 Mark a todo complete | U2 | u2-change-todos | Tick box, done state, complete endpoint |
| US1.4 Edit a todo's text | U2 | u2-change-todos | Edit mode, edit endpoint, done-todo refusal |
| US1.5 Delete a todo | U2 | u2-change-todos | Delete dialog, delete endpoint |
| US1.6 Keep todos across restarts | U1 | u1-walking-skeleton | Storage load and save, edge cases, startup logging |

## Cross-cutting concerns

| Concern | Units | How |
|---|---|---|
| Last change wins (FR8.1) | U1; U2 | U1 builds the change queue, and U2's operations run through it |
| Request checks and body limit (NFR5) | U1; U2 | U1 adds the 10 KB limit, and each Unit checks its own endpoints' input |
| Accessibility (NFR3) | U1; U2 | Each Unit meets the checklist items for the screens it builds |
| Logging (NFR7) | U1 | U1's request logging covers U2's endpoints automatically |
| Coverage and lint (NFR8) | U1; U2 | Each Unit keeps the suite at 80% or more and passing |

## Screens and controls to Units

| Mockup screen or control | Unit |
|---|---|
| A: page shell, add form, list of todos | U1 |
| A: row tick box, Edit, Delete, done state | U2 |
| B: empty list | U1 |
| C: loading and error with "Try again" | U1 |
| D: inline field error (add) | U1 |
| D: inline field error (edit) | U2 |
| E: editing a row | U2 |
| F: delete confirmation | U2 |
| G: failed add | U1 |
| G: failed complete, edit or delete; "no longer exists" | U2 |

## Order within each Unit

- **U1:** storage, then domain and queue, then API, then page, then startup. Each layer gets its tests before the next (test-after).
- **U2:** domain operations, then API endpoints, then row controls and dialog, then failure states.
