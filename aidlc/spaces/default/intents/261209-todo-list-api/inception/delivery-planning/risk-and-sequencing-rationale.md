# Risk and Sequencing Rationale

This file explains why the Bolts go in the order they do. A Bolt is one build pass over a piece of the work, ending in something that runs.

## Heuristic used

The order is walking-skeleton first, then value, following Cockburn's walking skeleton: build the thinnest slice that runs end to end before anything else.

A scoring model such as WSJF (Weighted Shortest Job First, which ranks work by value and urgency against size) was considered and not used [Q1]. With two Bolts and one dependency edge (U2 needs U1, per `inception/units-generation/unit-of-work-dependency.md`), there is only one valid order, so scoring would not change anything.

## Why Bolt 1 is first

- **The DAG requires it.** The dependency graph allows only U1 before U2, so no deviation from topological order needs justifying.
- **Risk first.** The biggest worry is losing or corrupting todos [Q3]. Bolt 1 builds the safe save, the one-at-a-time change queue and the restart behaviour (FR6, NFR6), and proves them with the end-to-end restart test before any further code depends on them.
- **Team practice.** team.md asks for a walking skeleton proved by one recorded command and approved before later Units start.
- **Value.** Adding and seeing todos (US1.1, US1.2) is usable on its own, so the team gets something it can try after Bolt 1.

## Why Bolt 2 is second

Complete, edit and delete (US1.3–US1.5) add value on top of a list that already persists. They reuse Bolt 1's queue and storage unchanged (contract C2 in `inception/contract-design/contract-summary.md`), so the risk left for them is mostly in the page states and the edge cases around concurrent changes.

## Risks carried into Construction

| Risk | Where it is handled |
|---|---|
| Duplicate todo if a create times out and the person retries (Contract Design R-02, accepted) | Bolt 1: watch for it in testing; the 10-second wait is far above the 1-second target |
| C2 operation signatures need to be asynchronous (Contract Design R-01, accepted) | Bolt 1 Functional Design pins the exact shapes |
| Request-check precedence and the `id` format (Contract Design R-03, R-04) | Bolt 1 Functional Design |
| One-week target | Two Bolts of size M; Bolt 2 can slip without losing the usable add-and-list product |
