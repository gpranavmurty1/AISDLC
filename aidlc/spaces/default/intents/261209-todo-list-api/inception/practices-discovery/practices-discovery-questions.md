# Practices Discovery — Questions

This is a new project, so these are suggested team practices drawn from the framework defaults and the draft in `team-practices.md`. Your answers decide what becomes the team's way of working.

## Q1. [Release engineer] How should changes reach the main branch?

A. Work on short-lived branches, each squash-merged into `main` as one commit (suggested)
B. Commit straight to `main`
C. Pull requests reviewed by a teammate before merging into `main`
X. Other (please specify)

[Answer]: A

## Q2. [Release engineer] Build a thin end-to-end slice first? A walking skeleton is a minimal version that runs the whole way through, built first to prove the pieces connect before the real features go in.

For this project that means: the page adds a todo, it is saved, and it shows in the list after a restart.

A. Yes, build the thin slice first (suggested)
B. No, build features in order without a first slice
X. Other (please specify)

[Answer]: A

## Q3. [Quality lead] When are tests written, and how much coverage is required?

A. Write each part, then its tests; at least 80% of lines covered; all tests pass before merging (suggested)
B. Tests first (test-driven), same 80% bar
C. Write each part, then its tests, with no coverage bar
X. Other (please specify)

[Answer]: A

## Q4. [Release engineer] How is the service run and released?

A. Runs locally or on one internal machine; anything merged to `main` must start and pass a quick check (suggested)
B. Hosted somewhere shared (please specify under Other)
C. Not yet decided
X. Other (please specify)

[Answer]: A

## Q5. [Developer] Which code style tools should the project use?

A. Prettier for formatting and ESLint for linting, strict TypeScript; lint must pass before merging (suggested)
B. Prettier only
C. No tools for now
X. Other (please specify)

[Answer]: A

## Q6. [Release engineer] Are there any hard rules the team must always or never follow?

For example "never commit secrets" or "always run tests before merging".

A. No hard rules beyond the answers above
B. Yes (please specify under Other)
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- Changes go on short-lived branches, each squash-merged into `main` as one commit (Q1)
- Build a thin end-to-end slice first: add a todo, save it, see it after a restart (Q2)
- Tests are written after each part; at least 80% of lines covered; all tests pass before merging (Q3)
- The service runs locally or on one internal machine; anything merged must start and pass a quick check (Q4)
- Prettier and ESLint with strict TypeScript; lint must pass before merging (Q5)
- No extra hard always/never rules (Q6)

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
