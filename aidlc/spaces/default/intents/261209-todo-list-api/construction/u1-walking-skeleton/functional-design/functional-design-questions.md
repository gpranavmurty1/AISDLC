# Functional Design — U1 `u1-walking-skeleton` — Questions

Inputs:
- U1 in `inception/units-generation/unit-of-work.md`: add and list, safe storage, startup.
- Its stories US1.1, US1.2 and US1.6 in `inception/user-stories/stories.md`.
- The requirements.
- The building blocks in `inception/domain-design/components.md`.
- Contracts C1 and C2 in `inception/contract-design/contract-summary.md`.

Most of U1's behaviour is already settled. These questions close the open points Contract Design left: R-02 (duplicates after a timeout) and R-04 (id format and how characters are counted). The order of request checks (Contract Design R-03) and the async shape of the domain operations (R-01) have one sensible answer each, so I'll set them in the design for you to see in the summary.

## Q1. [Architect] What should a todo's id look like?

A. A random UUID made by the service (for example `3f2b…-…`). It can't be guessed or collide, and it gives no hint of how many todos exist.
B. An increasing number (1, 2, 3…)
X. Other (please specify)

[Answer]: A

## Q2. [Architect] How is the 1–200 character limit counted?

A. Count characters as people see them, as Unicode code points, so an emoji counts as 1. Count after removing leading and trailing whitespace, including spaces, tabs and line breaks. The page and the service use the same rule.
B. Count JavaScript string length (UTF-16 units), where some emoji count as 2
X. Other (please specify)

[Answer]: A

## Q3. [Architect] If adding a todo times out after 10 seconds, the save may still finish, and a retry would add it twice. What should happen?

A. When an add times out, the page reloads the list before showing the error, keeping the typed text. If the todo landed, the person sees it and doesn't retry.
B. Accept the risk and do nothing extra
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- A todo's id is a random UUID made by the service (Q1)
- Text length is counted in Unicode characters (code points) after trimming leading and trailing whitespace. The page and the service share this rule (Q2)
- When adding times out, the page reloads the list before showing the error and keeps the typed text (Q3)
- Settled in the design, with no question needed:
  - Request checks run in a fixed order: body over 10 KB (`BODY_TOO_LARGE`), then malformed JSON or missing or non-string `text` (`BAD_REQUEST`), then the text rule (`TEXT_INVALID`).
  - Unknown `/api` routes return 404 `NOT_FOUND`, and wrong methods return 405, both in the error shape.
  - Every domain operation is asynchronous. A queued change works on a copy of the list and returns the new list plus the outcome. A failed save rejects only that change, and the queue moves on.
  - List order is the stored order.

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
