# Tech Stack Decisions — U1 `u1-walking-skeleton`

These follow the project rule (TypeScript on Node.js, Vitest, local JSON file, no external database), the team's Code Style and Testing Posture in `team.md`, and the U1 design in `construction/u1-walking-skeleton/functional-design/functional-spec.md` and `construction/u1-walking-skeleton/functional-design/rules.md`. The quality targets come from `inception/requirements-analysis/requirements.md`, and the API shape from `inception/contract-design/contract-summary.md`.

| Area | Choice | Why | Alternatives rejected |
|---|---|---|---|
| Runtime | Node.js 22 LTS, recorded in `engines` [Q1] | Current LTS. Has built-in `fetch`, `AbortSignal.timeout` and `crypto.randomUUID` | Node 20 (older); no minimum (unpredictable) |
| Language | TypeScript with strict settings | Project and team rule | — |
| HTTP | Built-in `node:http`, no framework [Q2] | No runtime dependencies. The design already defines routing, the 10 KB limit, the error shape and static serving | Fastify (extra dependency for features we specify anyway); Express (weaker defaults, more surface) |
| Ids | `crypto.randomUUID()` | Built in; meets the UUID decision | uuid package |
| Storage | JSON file through `node:fs/promises`, with temp file then rename | ADR-003; no database allowed | SQLite (forbidden by the project rule) |
| Web UI | Plain TypeScript compiled by `tsc` to ES modules, served by HttpApi | ADR-004 | A UI framework (not needed for one screen) |
| Tests | Vitest with `@vitest/coverage-v8`, 80% line floor; DOM tests use `happy-dom` | Team Testing Posture | Jest |
| Lint and format | ESLint with `typescript-eslint`, and Prettier | Team Code Style | — |
| Scripts | `npm run build`, `start`, `test`, `lint`, `verify` | `verify` is the recorded skeleton verification command (build, lint, tests with coverage, then the restart check) | — |
| Logging | Small in-house JSON line writer to stdout [Q3] | No dependency; NFR7 fields only | pino (extra dependency) |

## Other Inherited Requirements for U1

| ID | Requirement | Check |
|---|---|---|
| NFR3.1 | U1's page parts meet the accessibility checklist items A1–A14 that apply to them (`inception/refined-mockups/accessibility-checklist.md`): keyboard-only add, labelled field and button, announced status and errors, and done state shown by text as well as style | DOM tests for labels, live-region text and the "(done)" word; manual keyboard pass in the skeleton checkpoint |
| NFR8.1 | At least 80% line coverage with Vitest; tests and lint pass before merge | `npm run verify` fails below the floor |
| NFR9.1 | The page uses only features in current Chrome, Edge, Firefox and Safari: ES2022 modules, `fetch` and `AbortController`, with no transpiled polyfills | `tsc` target ES2022; manual check in one browser at the checkpoint |
