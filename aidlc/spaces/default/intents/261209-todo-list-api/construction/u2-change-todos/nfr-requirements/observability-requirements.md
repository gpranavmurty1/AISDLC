# Observability Requirements — U2 `u2-change-todos`

Derived from NFR7 in `inception/requirements-analysis/requirements.md`, the endpoints in `construction/u2-change-todos/functional-design/rules.md` (BR8.1), and the workflows in `construction/u2-change-todos/functional-design/functional-spec.md`. IDs carry on from U1's. U2 adds no event, field or level.

| ID | Requirement | Check |
|---|---|---|
| NFR7.6 | Each complete, edit and delete request writes one `request` line with its method, path, status and duration. The path holds the todo's id, so the log shows which todo was changed or deleted, and when. | API test of the log call for each endpoint |
| NFR7.7 | A failed save of a complete, edit or delete writes an `error` line with the cause and the same `requestId` as its `request` line. | API test with a store that fails |
| NFR7.8 | Neither the old nor the new text of a todo reaches the log. | API test that searches the log calls for the text |

## Health and metrics

Nothing changes from U1: the health check is the list endpoint, and the error rate is the number of `request` lines with status 500 or above. The log doesn't say who made a change, because there is no sign-in. There are no alerts and no SLOs.
