# Team Allocation

This file says who builds each Bolt. A Bolt is one build pass over a piece of the work, ending in something that runs. A mob is the group that builds a Bolt together.

Team Formation was skipped for this work, so the AI developer agent builds every Bolt, and you review and approve each one at its checkpoint.

| Bolt | Units | Mob | Human role |
|---|---|---|---|
| Bolt 1 — walking skeleton | U1 `u1-walking-skeleton` | AI developer agent (`aidlc-developer-agent`) | Approves the plan, the verification command and the skeleton checkpoint |
| Bolt 2 — change todos | U2 `u2-change-todos` | AI developer agent (`aidlc-developer-agent`) | Approves the plan and the Unit checkpoint |

There is one team, so no cross-team board is needed. Each Bolt follows the team's code style (Prettier, ESLint, strict TypeScript) and testing posture (test-after with Vitest, 80% coverage), as recorded in `inception/practices-discovery/team-practices.md`.
