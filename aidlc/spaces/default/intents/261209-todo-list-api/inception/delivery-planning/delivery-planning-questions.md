# Delivery Planning — Questions

Inputs:
- The two Units from `inception/units-generation/`: U1 is the walking skeleton, the thin end-to-end slice that proves the whole thing hangs together; U2 adds complete, edit and delete, and depends on U1.
- The contract in `inception/contract-design/contract-summary.md`.
- The team practices: walking skeleton first, test-after with Vitest at 80% coverage, runs locally.

Team Formation was skipped, so the AI developer agent builds every Bolt (a Bolt is one build pass over a piece of the work, ending in something that runs). Because U2 needs U1, there is only one possible order and nothing can be built at the same time.

## Q1. [Delivery] How should the work be grouped and ordered?

A. Two Bolts, one per Unit. Bolt 1 is U1, the walking skeleton, proved end to end and approved by you before anything else. Bolt 2 is U2. This is skeleton first, then value. No scoring model is needed for two Bolts in a fixed order.
B. One Bolt containing both Units
X. Other (please specify)

[Answer]: A

## Q2. [Delivery] Is anything outside this team going to hold us up (another team's API, data, an approval, a machine to run on)?

A. Nothing. Everything runs on one machine with `npm`, and no outside team or service is involved.
B. Yes: the internal machine the service will run on needs to be arranged
X. Other (please specify)

[Answer]: A

## Q3. [Delivery] What worries you most about this build, so we tackle it early?

A. Losing or corrupting todos (safe saving and restarts). This is already in Bolt 1.
B. The page being usable by keyboard and screen reader
C. Hitting the one-week target
X. Other (please specify)

[Answer]: A

## Q4. [Delivery] Which check should prove each finished Unit works?

A. `npm run verify`, a script U1 creates. It runs lint, typecheck, and the Vitest suite with the 80% coverage check, including an end-to-end test that starts the service on a temporary data file, loads the page, adds a todo through the API, restarts the service, and checks the todo is still listed. I'll record it now for you to approve.
B. Decide later: the first checkpoint asks before running any check
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- There are two Bolts, one per Unit, built one after the other by the AI developer agent (Q1):
  - Bolt 1 is U1, the walking skeleton. It is proved end to end and approved by you before Bolt 2 starts.
  - Bolt 2 is U2: complete, edit and delete.
- Nothing outside the team blocks the work. Everything runs on one machine with `npm` (Q2)
- The biggest worry is losing or corrupting todos. Safe saving and restarts are built and proved in Bolt 1 (Q3)
- Each finished Unit is proved by `npm run verify`, which U1 creates. It runs lint, typecheck, and Vitest with the 80% coverage check, including an end-to-end restart test through the page and the API. I'll record it for your approval next (Q4)

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
