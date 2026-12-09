# Domain Design — Questions

Inputs: requirements FR1–FR8 and NFR1–NFR9 (`inception/requirements-analysis/requirements.md`), user stories US1.1–US1.6 (`inception/user-stories/stories.md`), the refined mockups (`inception/refined-mockups/`) and the team practices (TypeScript on Node.js, Vitest, local JSON file, one machine). The product has one entity, the Todo. These questions settle how the code is split into building blocks; how they are packaged and deployed is decided later.

## Q1. [Architect] How should the service side be split into building blocks?

A. Three blocks: an HTTP API layer (routes, request checks, error shapes), a Todo domain block (the rules: text 1–200 characters, done is one-way, not-found), and a Storage block (load and save the JSON file safely). The API calls the domain, and the domain calls storage. Each can be tested on its own.
B. Two blocks: the API plus rules together, and Storage separately
C. One block containing everything
X. Other (please specify)

[Answer]: A

## Q2. [Architect] Who owns the order of changes when two arrive close together (FR8.1, last change wins)?

A. The Todo domain block runs one change at a time, in arrival order. Each change is applied to the in-memory list and saved before the next starts, so the file is never written by two changes at once.
B. Storage locks the file, and the domain does not know about ordering
X. Other (please specify)

[Answer]: A

## Q3. [Designer] How should the web page be organised in code?

A. One Web UI block (plain TypeScript in the browser, no framework). It owns the screens and states from the mockups and talks to the service only through the HTTP API.
B. Use a UI framework such as React for the page
X. Other (please specify)

[Answer]: A

## Q4. [Architect] Who serves the web page's files to the browser?

A. The same HTTP API block also serves the page's static files, so there is one address and no cross-origin setup
B. A separate static file server
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- The service has three building blocks: an HTTP API (routes, request checks, error shapes), a Todo domain (the rules), and Storage (safe load and save of the JSON file). The API calls the domain, and the domain calls storage (Q1)
- The Todo domain owns the Todo entity and applies changes one at a time, in arrival order, saving each before the next. This gives "last change wins" with no clashing writes (Q2)
- The web page is one Web UI block in plain TypeScript with no framework, talking to the service only through the API (Q3)
- The HTTP API also serves the page's files, so there is one address (Q4)

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
