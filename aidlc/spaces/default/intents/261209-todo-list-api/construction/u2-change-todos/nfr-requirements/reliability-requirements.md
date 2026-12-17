# Reliability Requirements — U2 `u2-change-todos`

Derived from NFR6 in `inception/requirements-analysis/requirements.md`, the rules in `construction/u2-change-todos/functional-design/rules.md`, the workflows in `construction/u2-change-todos/functional-design/functional-spec.md`, and contract C2 in `inception/contract-design/contract-summary.md`. IDs carry on from U1's. U1's safe save, startup and shutdown requirements cover U2's changes with nothing added.

| ID | Requirement | Rule | Check |
|---|---|---|---|
| NFR6.8 | Every complete, edit and delete that was answered with success is still in effect after a restart. | BR7.1–BR7.3, BR3.2 | The restart check in `npm run verify`, extended to complete one todo, edit one and delete one before the restart |
| NFR6.9 | If a complete, edit or delete can't be saved, the todo stays as it was, in memory and on disk, and the next change still runs. | BR3.2, BR7.5 | Domain test of each operation with a store that fails |
| NFR6.10 | A success that changes nothing doesn't write the file, so it succeeds even when the disk is full. | BR7.1, BR7.2, BR7.5 | Domain test with a store that fails |
| NFR6.11 | Text typed into an edit is lost only when the person cancels. It survives a refused save, a failed save, a timeout and a list reload. If the todo is gone or done, the banner shows the text, even when the reload that follows fails and the load error view is showing. | BR9.3–BR9.5 | Page test of each case |
| NFR6.12 | Sending the same change twice does no harm. A repeated complete or edit succeeds with the same result, and a repeated delete answers 404. | BR7.1–BR7.3 | API tests |

## Availability and recovery

There is no availability target, as in U1. Deleting is permanent: recovering a deleted todo means restoring a copy of the data file, which also undoes every later change.
