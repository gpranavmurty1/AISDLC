# Unit Test Instructions — U1 `u1-walking-skeleton`

## Test framework setup

- Vitest with `@vitest/coverage-v8`, configured in `vitest.config.ts` at the repository root. Tests run in the node environment by default. A page test under `src/web/` uses `happy-dom` by starting with the line `// @vitest-environment happy-dom`.
- Install once with `npm install` from the workspace root. No other setup is needed: tests create their own temp folders and start servers on port 0.

## How to run this Unit's tests

Every command runs from the workspace root.

Unit and API tests for U1:

```bash
npx vitest run src/domain/todo.test.ts src/domain/todoDomain.test.ts src/storage/fileStore.test.ts src/storage/lock.test.ts src/api/api.test.ts src/config.test.ts src/log.test.ts src/web/app.test.ts
```

U1 performance test (NFR1.1, NFR1.2), run on its own and without coverage:

```bash
npx vitest run src/api/perf.test.ts
```

U1 restart check (NFR6.5), after a build:

```bash
npm run build && node scripts/restart-check.mjs
```

U1 process check (NFR6.4, NFR6.6, NFR6.7), after a build. It starts the built service, makes it refuse bad starts, and sends SIGTERM during a save. `scripts/slow-save.mjs` slows the save down for the test:

```bash
npm run build && node scripts/process-check.mjs
```

## Expected coverage targets

- Project-wide floor: at least 80% line coverage (team Testing Posture, NFR8.1). It is set as `coverage.thresholds.lines = 80` in `vitest.config.ts`. Build and Test checks it on the full suite with `npx vitest run --coverage --exclude src/api/perf.test.ts`. It is never lowered.
- Coverage is not judged on the Unit-scoped command above.

## Mocking and stubbing guidance

- Domain tests use an in-memory fake store implementing `load` and `save`. The fake can fail on demand and can delay.
- Storage tests use real files in `fs.mkdtemp` temp folders. A failed rename is forced by making the target path a folder.
- API tests use the real server, domain and file store on a temp data file. A save failure is forced by making the data folder read-only, or by injecting a failing store.
- Page tests stub `globalThis.fetch` with `vi.fn()`. Timeouts use fake timers or an aborted signal.

## Test data management

- Every test creates its own temp folder and removes it in `afterEach`. No shared fixtures on disk.
- The perf test seeds 200 todos by writing a valid version-1 data file before starting the server.
