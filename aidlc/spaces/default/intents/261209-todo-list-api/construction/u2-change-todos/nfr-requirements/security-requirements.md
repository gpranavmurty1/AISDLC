# Security Requirements — U2 `u2-change-todos`

Derived from NFR4 and NFR5 in `inception/requirements-analysis/requirements.md`, the rules in `construction/u2-change-todos/functional-design/rules.md`, the workflows in `construction/u2-change-todos/functional-design/functional-spec.md`, and contract C1 in `inception/contract-design/contract-summary.md`. IDs carry on from U1's, whose requirements stay in force for every endpoint.

## Threat context

U2 adds the first calls that change or destroy existing todos. There is still no sign-in, so anyone who can reach the service can complete, edit or delete any todo. The team accepted that risk (NFR4). What U2 has to guard against:
- another website making a teammate's browser complete or delete todos, which needs no request body and so no special content type;
- ids made to crash the service or reach something other than a todo;
- todo text running as markup in the new places it appears: labels, the dialog, the edit field and the banner;
- the page's checks being bypassed by calling the API directly.

## Requirements

| ID | Requirement | Rule | Check |
|---|---|---|---|
| NFR4.4 | Complete, edit and delete need no sign-in and are open to anyone who can reach the service. This is the same accepted risk as NFR4.3. Deleting has no undo, so the way back is a copy of the data file. | BR7.3 | README review |
| NFR5.9 | Every complete, edit and delete request must come from the page's own site, including those with no body. Others get 403 and change nothing. | BR8.2 | API test of each endpoint with a foreign Origin, and with neither Origin nor Sec-Fetch-Site |
| NFR5.10 | Any id that matches no stored todo answers 404: not a UUID, very long, or holding encoded characters. An id that can't be decoded also answers 404. No id can stop the service or reach a file. | BR7.4, BR8.1 | API tests with those ids, then a normal call that still works |
| NFR5.11 | The 10 KB body limit applies to all three endpoints, whether the size is declared or streamed. A smaller body sent to complete or delete is ignored. | BR8.2 | API tests with an 11 KB body sent both ways |
| NFR5.12 | TodoDomain enforces every rule itself: the todo exists, it isn't done, and the text rule. | BR7.1–BR7.3 | Domain tests, and API tests that bypass the page |
| NFR5.13 | The page shows todo text, and the person's typed text, as plain text in row labels, the dialog, the edit field and the banner. | BR9.4, BR9.7, BR9.12 | Page tests with markup in the text |

## Dependencies

U2 adds no runtime or development dependency.
