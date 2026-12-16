# Code Generation Plan — U1 `u1-walking-skeleton`

## Summary

- Builds: the walking skeleton. A Node.js 22 TypeScript service (storage, domain queue, HTTP API, static page) plus a plain TypeScript page that lists and adds todos, which survive a restart.
- Touches: `package.json`, `tsconfig*.json`, `vitest.config.ts`, `eslint.config.js`, `.prettierrc`, `src/{storage,domain,api,web}/`, `src/main.ts`, `src/log.ts`, `scripts/restart-check.mjs`, `.github/workflows/verify.yml`, `deploy/todo.service`, `README.md`, and `.gitignore` (append only).
- Tests: about 40 Vitest tests, with 5–8 per component across config, log, storage, domain, API and page. Also an API perf test (200 todos, median at most 200 ms) and the restart check.

Sources: the functional design (`construction/u1-walking-skeleton/functional-design/functional-spec.md`, `rules.md`, `entities.md`), the NFR design (`construction/u1-walking-skeleton/nfr-design/`), `construction/u1-walking-skeleton/infrastructure-design/infrastructure-specification.md` and `cicd-pipeline.md`, and contracts C1/C2 in `inception/contract-design/contract-summary.md`. Methodology is test-after, so each layer is implemented and then tested. Stories: US1.1 (add), US1.2 (list), US1.6 (keep across restarts).

## Steps

- [x] **Step 1 — Project structure and production configuration (all stories).** `package.json` with `"type": "module"`, `engines.node >=22`, and scripts `build`, `start`, `test`, `lint`, `verify`. Dev dependencies only: `typescript`, `vitest`, `@vitest/coverage-v8`, `happy-dom`, `eslint`, `typescript-eslint`, `@eslint/js`, `prettier`, `@types/node`. Also `tsconfig.json` (strict, NodeNext, ES2022), `tsconfig.build.json` (service, writes to `dist/`), `src/web/tsconfig.json` (DOM, ES2022, writes to `dist/web/`), `eslint.config.js`, `.prettierrc`, and `.gitignore` additions (`node_modules/`, `dist/`, `coverage/`, `data/`). Then run `npm install`.
- [x] **Step 2 — Test runner bootstrap.** `vitest.config.ts`: node environment by default, `happy-dom` for `src/web/**`, and v8 coverage with `thresholds.lines = 80` over `src/**`. Excluded from coverage: the perf test, `src/main.ts` and `src/web/main.ts`; both entry points are wiring that the restart check and the page tests exercise. Record the unit-scoped command in `unit-test-instructions.md`, and check that it runs.
- [x] **Step 3 — Data model: implement (US1.1, US1.6).** `src/domain/todo.ts`:
  - The `Todo` type with `id` (string UUID), `text` (string), `done` (boolean) and `createdAt` (ISO string). These come from entities.md Todo, C2.
  - The `TodoFile` type `{ version: 1, todos: Todo[] }` (entities.md TodoList).
  - `normaliseText()`, which trims and counts code points (BR1.1).
  - `isValidTodoFile()` (BR4.4).
  - The `Outcome` union `ok | textInvalid | notFound | todoDone | saveFailed` and `ChangeResult` (C2, BR3.1).
- [x] **Step 4 — Data model: tests.** `src/domain/todo.test.ts`, about 7 tests: trimming, the empty-text message, 200 versus 201 code points, an emoji counted as one character, and file validation for a good file, a duplicate id, the wrong version and a bad field.
- [x] **Step 5 — Storage: implement (US1.6).** `src/storage/fileStore.ts`:
  - `load()`: a missing file gives an empty list. A bad file throws `StartupError` naming the file and never writes (BR4.1, BR4.2).
  - `save()`: same-folder temp file with mode 0600, `sync`, `rename`, folder `fsync` (best effort), and temp-file cleanup on error (BR4.3).
  - `removeStrayTempFiles()`.
  - `src/storage/lock.ts`: `acquireLock()` with the `wx` flag and a pid; stale-lock reclaim through `process.kill(pid, 0)`; refusal when another live copy holds it; `releaseLock()` (scalability-design.md).
- [x] **Step 6 — Storage: tests.** `src/storage/fileStore.test.ts` and `lock.test.ts`, about 10 tests in temp folders:
  - Load: missing file, valid file, non-JSON (file untouched), invalid shape.
  - Save: save then reload; a failed rename leaves the old file and no temp file; stray temp files are removed.
  - Lock: acquire and release, refused while another live pid holds it, stale pid reclaimed.
- [x] **Step 7 — Business logic: implement (US1.1, US1.2).** `src/domain/todoDomain.ts`:
  - `list()` returns the in-memory array (BR1.3).
  - `enqueue(change)` is a promise chain with a limit of 100 waiting changes. It runs each change on the current list, saves `next`, and swaps it in only after the save resolves; a failure resolves `saveFailed` and the chain continues (BR3.1, BR3.2).
  - `create(text)` checks the text rule, then builds a Todo with `crypto.randomUUID()`, `done: false` and `createdAt` now, and appends it (BR1.1, BR1.2).
  - `close()` refuses changes that have not started and waits for the current one, up to 5 s (NFR6.6).
- [x] **Step 8 — Business logic: tests.** `src/domain/todoDomain.test.ts`, about 8 tests with a fake store:
  - Create succeeds and appends.
  - Text refused with nothing saved.
  - Save failure keeps the old list and the next change still runs.
  - Order is kept under 20 concurrent creates.
  - The 101st waiting change is refused.
  - List doesn't wait for a slow save.
  - Close waits for the change in progress.
- [x] **Step 9 — API: implement (US1.1, US1.2).**
  - `src/api/server.ts`: a `node:http` server with `headersTimeout` 10 s and `requestTimeout` 30 s, a top-level try/catch that answers 500 INTERNAL, the request id and `X-Request-Id`, and the request log line.
  - `src/api/router.ts`: `/api/todos` GET and POST; unknown `/api` paths answer 404 NOT_FOUND; a wrong method answers 405 with `Allow` (BR2.4).
  - `src/api/body.ts`: the 10,240-byte limit (Content-Length and streamed), 413 with `Connection: close`, JSON media type with parameters allowed, guarded parse, and the shape check (BR2.1, BR2.2).
  - `src/api/origin.ts`: changes must carry an Origin that matches Host, or `Sec-Fetch-Site: same-origin`, else 403 (security-design.md).
  - `src/api/static.ts`: query string stripped, `/` mapped to `index.html`, decode failure or NUL answers 404, containment check, known file types only, `no-cache` and ETag (BR2.5).
  - `src/api/errors.ts`: maps each Outcome to C1 codes and statuses, and adds the security headers (CSP, nosniff, Referrer-Policy).
- [x] **Step 10 — API: tests.** `src/api/api.test.ts`, about 14 tests against a real server on port 0 with a temp data file:
  - Requests: list empty; create 201 then list; text too long 400 TEXT_INVALID; empty text; 11 KB body 413, sent with Content-Length and chunked; malformed JSON 400; missing text 400.
  - Routes and origin: unknown route 404; wrong method 405 with Allow; cross-site POST 403.
  - Static and safety: `/` serves the page; `/%`, `/%00` and `/../package.json` answer 404; the security headers are present; a forced save failure gives 500 SAVE_FAILED with no path leaked.
  - `src/api/perf.test.ts`: 200 seeded todos, median of 20 calls at most 200 ms for both list and create (NFR1.1, NFR1.2).
- [x] **Step 11 — Config, logging and entry point: implement (US1.6).**
  - `src/config.ts`: HOST, PORT and TODO_DATA_FILE with defaults, and PORT validation (BR5.1).
  - `src/log.ts`: JSON lines with allow-listed fields only (NFR7).
  - `src/main.ts`: the startup order from reliability-design.md (config, then folder, then lock, then stray temp files and load, then listen, then the startup log with a hint); listen errors; SIGINT and SIGTERM shutdown with lock release; `uncaughtException` handling.
- [x] **Step 12 — Config and logging: tests.** `src/config.test.ts` and `src/log.test.ts`, about 7 tests: defaults, overrides, a bad PORT, JSON line shape, the hint on loopback, and todo text never logged.
- [x] **Step 13 — Frontend: implement (US1.1, US1.2).**
  - `src/web/index.html`: `lang="en"`, h1 "Team Todos", a labelled "New todo" field with an Add button, `ul aria-label="Todos"`, a polite status region, and an alert region. No inline script or style; `data-testid` on interactive elements.
  - `src/web/styles.css`: a centred column about 640 px wide, with tokens from refined mockups.
  - `src/web/api.ts`: `fetch` with `AbortSignal.timeout(10000)`.
  - `src/web/app.ts`:
    - Loading, empty and error views, with "Try again" (BR6.3).
    - Text check mirroring BR1.1 (BR6.2).
    - Rendering with `textContent` only (BR6.1).
    - Done rows show a disabled ticked box, crossed-out text and "(done)" (BR6.6).
    - Add flow: "Adding…", repeat presses ignored, clear the field and announce "Todo added" (BR6.5).
    - On an add timeout, reload the list and keep the text (BR6.4).
  - `src/web/main.ts` boots the page.
- [x] **Step 14 — Frontend: tests.** `src/web/app.test.ts` with happy-dom and a mocked `fetch`, about 8 tests:
  - Views: loading then list; empty message; load error then Try again.
  - Validation: empty text shows the inline error and sends nothing.
  - Add: success clears the field and announces; server error keeps the text; timeout reloads the list and keeps the text.
  - Rendering: `<script>` text shown literally; a done row shows "(done)"; labels present.
- [x] **Step 15 — Environment and build configuration.**
  - `scripts/restart-check.mjs`: start the built service on a temp file and a free port, create a todo with an Origin header, SIGTERM, start again, and assert the todo is listed.
  - The `npm run verify` chain: typecheck, then lint and prettier check, then `vitest run --coverage` (perf excluded), then the perf test, then the build, then the restart check.
  - `.github/workflows/verify.yml`, as in cicd-pipeline.md.
  - `deploy/todo.service`, the optional systemd unit.
- [x] **Step 16 — Documentation and traceability.** `README.md`:
  - How to run, the configuration variables and their defaults, `HOST=0.0.0.0` to share on the network, and the accepted no-sign-in risk.
  - curl usage needs an Origin header; one process per data file.
  - Backup by copying the file, rollback, and the systemd option.

  Then run the full `npm run verify` locally.

## Story Traceability

| Story | Steps |
|---|---|
| US1.1 Add a todo | 3, 4, 7, 8, 9, 10, 13, 14 |
| US1.2 See the shared list | 7, 8, 9, 10, 13, 14 |
| US1.6 Keep todos across restarts | 3, 4, 5, 6, 11, 12, 15 |

## Testing Contract

```json
{
  "version": 1,
  "methodology": "test-after",
  "source": "team",
  "ordering": "For each testable layer, we implement the layer first and then write and run that layer's Vitest tests before moving on to the next layer.",
  "scope": "feature",
  "test_strategy": "standard",
  "project_type": "greenfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop`, `classic` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    },
    {
      "layer": "team",
      "text": "- **Methodology**: test-after\n- **Methodology evidence**: Affirmed in the interview (Q3, answer A: \"Write each part, then its tests\"); matches the org default and the project's named test tool, Vitest. Nobody asked for test-first.\n- **Ordering**: For each testable layer, we implement the layer first and then write and run that layer's Vitest tests before moving on to the next layer.\n- **Coverage floor**: at least 80% line coverage, measured by Vitest's coverage reporter (Q3).\n- **Test strategy**: Standard — unit tests for the todo logic and storage, plus API-level tests for create, list, complete, edit and delete, each covering the happy path and at least two error or edge cases (for example empty text, unknown todo id, unreadable JSON file).\n- **Merge gate**: the full Vitest suite runs and all tests pass before anything is merged into `main` (Q3); the coverage floor is never lowered to make a run pass."
    }
  ],
  "obligations": {
    "strategy": "standard",
    "strategy_volume": [
      "Five to eight tests per component.",
      "Unit tests plus integration tests for key boundaries.",
      "Add E2E, performance, or security tests when requirements demand them."
    ],
    "scope_floor": [
      "Meet an 80% line-coverage floor.",
      "Run the selected tests in CI before merge."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "test-after",
    "runner_step": "Bootstrap the minimal test runner/configuration and record the exact unit-scoped command.",
    "runner_ready_before_first_test": true,
    "testable_layers": [
      "Data model / database behavior",
      "Repository / data access",
      "Business logic",
      "API / endpoint",
      "Frontend behavior"
    ],
    "steps": [
      "Project structure and production configuration skeleton.",
      "Bootstrap the minimal test runner/configuration and record the exact unit-scoped command.",
      "Data model / database behavior - implement.",
      "Data model / database behavior - write and run its tests after implementation.",
      "Repository / data access - implement.",
      "Repository / data access - write and run its tests after implementation.",
      "Business logic - implement.",
      "Business logic - write and run its tests after implementation.",
      "API / endpoint - implement.",
      "API / endpoint - write and run its tests after implementation.",
      "Frontend behavior - implement.",
      "Frontend behavior - write and run its tests after implementation.",
      "Environment/build configuration.",
      "Documentation and traceability."
    ]
  },
  "input_sha256": "sha256:c97871de4eb3711f172c983f45b68cc4e4a15c6fa4dfd19a3cf7a28852b54afb",
  "contract_sha256": "sha256:3d202e9b0dd94be18ac99d9a8f7b4623cd5409a0b12b66256a8bf2a4fa1f2b3f"
}
```
