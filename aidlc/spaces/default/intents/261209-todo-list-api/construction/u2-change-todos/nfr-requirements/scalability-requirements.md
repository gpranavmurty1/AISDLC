# Scalability Requirements — U2 `u2-change-todos`

Derived from NFR2 in `inception/requirements-analysis/requirements.md`, the queue rule BR7.5 in `construction/u2-change-todos/functional-design/rules.md`, the "Two people at once" table in `construction/u2-change-todos/functional-design/functional-spec.md`, and contract C2 in `inception/contract-design/contract-summary.md`. IDs carry on from U1's.

| ID | Requirement | Target | Check |
|---|---|---|---|
| NFR2.6 | Several people changing todos at once | 20 changes sent together, mixing completes, edits and deletes, each get an answer that fits the order they were applied in. The list and the file agree afterwards. | API test with 20 mixed concurrent changes, then a reload of the file |

U1's limits carry over unchanged: up to 1,000 todos, up to 20 people, one process per data file, and at most 100 waiting changes. U2's changes share the queue with adds, so the limit of 100 covers all of them together. Past it, a change is refused with SAVE_FAILED.

There are no scaling triggers or capacity plans. Deleting is the only way the list gets shorter.
