# Scalability Requirements — U1 `u1-walking-skeleton`

Derived from NFR1 and NFR2 in `inception/requirements-analysis/requirements.md`, the change queue in `construction/u1-walking-skeleton/functional-design/rules.md` (BR3.1), and the single-process design in `construction/u1-walking-skeleton/functional-design/functional-spec.md`.

| ID | Requirement | Target |
|---|---|---|
| NFR2.2 | Data size | Designed for up to 1,000 todos (five times NFR2), with a data file under 400 KB. Beyond that, saves slow down linearly, and that is acceptable. |
| NFR2.3 | Concurrent people | Up to 20 people on the team using the page at once. Changes are serialized by the queue (BR3.1). Reads are concurrent. |
| NFR2.4 | Scaling model | None. One process, one machine, one file. Running a second process against the same file is not supported, and the README says so. |

Checks: the Vitest suite includes a test that saves and reloads 1,000 todos (NFR2.2), and one that fires 20 concurrent creates and asserts all 20 are stored exactly once (NFR2.3). The change queue holds at most 100 waiting changes. Beyond that, a change is refused at once with 500 SAVE_FAILED and the cause "busy" is logged, so memory can't grow without bound.

There are no scaling triggers or capacity plans beyond this. A move to a database or several processes would be a new piece of work, because the project rules forbid an external database.
