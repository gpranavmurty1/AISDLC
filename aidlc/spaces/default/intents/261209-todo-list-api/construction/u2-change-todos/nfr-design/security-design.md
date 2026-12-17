# Security Design — U2 `u2-change-todos`

This design meets NFR4.4 and NFR5.9–NFR5.13 from `construction/u2-change-todos/nfr-requirements/security-requirements.md`. It applies the request checks and rules described in `construction/u2-change-todos/functional-design/functional-spec.md`, and the error shape of contract C1 in `inception/contract-design/contract-summary.md`. U1's layers (server timeouts, response headers, static files, crash safety) cover U2's endpoints unchanged.

## Request checks, in order

| Layer | Design | Requirement |
|---|---|---|
| Router | Split the raw path on `/` first, then decode the id segment once. An encoded slash therefore stays inside the id and can't reach another route. An empty segment, or one that can't be decoded, answers 404. A wrong method answers 405 with the `Allow` header for that path. | NFR5.10 |
| Origin check | U1's check runs in the router before any handler, for every method other than GET, HEAD and OPTIONS. U2's three routes go through the same place, so no handler can forget it. | NFR5.9 |
| Body | Edit uses U1's reader (size, JSON media type, shape). Complete and delete use the same size-limited reader and drop the bytes: no media type check and no parsing. Both refuse over 10,240 bytes with 413, whether declared or streamed, before the domain is called. | NFR5.11 |
| Id | Compared for equality with the stored ids, and used for nothing else: never in a file path, a pattern or an answer. A very long id is bounded by Node's 16 KB header limit; past that, Node itself refuses the request before the router runs. | NFR5.10 |
| Domain | TodoDomain checks existence, then done, then the text, on the change's turn in the queue. It trusts nothing from the page. | NFR5.12 |

Complete is the endpoint most exposed to another website: a POST with no body needs no browser permission check first. The origin check is what stops it. PATCH and DELETE from another site are stopped twice, because the browser asks permission first and the service never grants it.

## Page

| Concern | Design | Requirement |
|---|---|---|
| Todo text in labels | Set with `setAttribute("aria-label", …)`, which never parses markup. | NFR5.13 |
| Todo text in the dialog and banner | Set with `textContent`. | NFR5.13 |
| Text in the edit field | Set through the field's `value`. | NFR5.13 |
| Ids in request addresses | Passed through `encodeURIComponent`. | NFR5.10 |
| Content-Security-Policy | Unchanged (`default-src 'self'`). Hiding and crossing out use the `hidden` attribute and classes, never inline styles. | NFR5.13 |

## Accepted and remaining risks

- **No sign-in (NFR4.4):** anyone who can reach the service can change or delete any todo. The README says so, says that deleting can't be undone, and tells people to copy the data file if they want a way back.
- **No record of who:** the log shows which todo was changed and when, not by whom.
- **Misleading host names:** the origin check compares the page's address with the address the request was sent to. A hostile site that points its own domain name at the service's address (DNS rebinding) would make the two match. U1's add has the same gap. Closing it means checking the `Host` header against a list of allowed names, which would be a new setting for whoever runs the service. U2 doesn't add it; it is recorded here so the team can decide.

No secrets, encryption or file permissions change.
