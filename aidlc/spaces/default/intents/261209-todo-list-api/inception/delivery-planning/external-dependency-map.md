# External Dependency Map

This file lists anything outside the team that could hold up a Bolt. A Bolt is one build pass over a piece of the work, ending in something that runs.

Nothing outside this team blocks either Bolt [Q2]. The service runs on one machine with `npm`, keeps todos in a local JSON file (project rule: no external database), and needs no outside API, data, approval or hand-off from another team.

| Dependency | Owner | Lead time | Blocks | If it slips |
|---|---|---|---|---|
| — | — | — | — | — |

These tools are needed on the build machine but are not dependencies on another team:
- Node.js and npm.
- The packages named in the plan: TypeScript, Vitest with its coverage reporter, ESLint and Prettier.
- A current desktop browser for the page (NFR9).
