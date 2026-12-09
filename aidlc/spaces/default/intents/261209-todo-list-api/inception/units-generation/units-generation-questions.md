# Units Generation — Questions

Inputs: the four building blocks in `inception/domain-design/components.md` (WebUi, HttpApi, TodoDomain, TodoStorage) and ADR-001 to ADR-004, the requirements, the six user stories, and the refined mockups. The team builds a walking skeleton first: the page adds a todo, the service saves it to the JSON file, and it still shows after a restart (team.md, Walking Skeleton). These questions settle how the work is split into Units. The order Units are built in is decided in Delivery Planning.

## Q1. [Architect] How should the work be split into Units?

A. Two vertical slices. U1, the walking skeleton: add and list todos across the page, API, rules and safe storage, plus startup, so it runs end to end and survives a restart. U2: complete, edit and delete, with their page states, built on U1. Each Unit runs on its own.
B. One Unit per building block (storage, rules, API, page). The first Unit alone can't run end to end, which works against the walking skeleton.
C. One Unit for everything
X. Other (please specify)

[Answer]: A

## Q2. [Architect] How is the product deployed?

A. One Node.js process that serves both the API and the page, started with an `npm` script on one machine (matches team.md, Deployment, and ADR-004)
B. Separate processes for the page and the API
X. Other (please specify)

[Answer]: A

## Q3. [Architect] Where do the storage edge cases go: first run, an unreadable file, a crash mid-save, and a full disk (US1.6)?

A. In U1, with the storage itself, so the skeleton's "survives a restart" check is trustworthy from day one
B. In a separate later hardening Unit
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- There are two Units, each a vertical slice through all four building blocks, and both are kind `service` (Q1):
  - **U1 `u1-walking-skeleton`:** add and list todos on the page, the API, the rules, and safe storage, plus service startup and configuration. It runs end to end on its own and survives a restart. It covers US1.1, US1.2 and US1.6. Size M.
  - **U2 `u2-change-todos`:** complete, edit and delete, with their page states (delete dialog, failure banners, "no longer exists"). It depends on U1. It covers US1.3, US1.4 and US1.5. Size M.
- One Node.js process serves both the API and the page, started with an `npm` script on one machine (Q2)
- The storage edge cases are built in U1: first run, unreadable file, crash mid-save and full disk (Q3)

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
