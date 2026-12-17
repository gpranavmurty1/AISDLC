# Build Instructions

U1 and U2 build together as one service, from the workspace root.

## Prerequisites

- Node.js 22.13 or later, with npm.
- No database, cloud account, secret or environment variable is needed to build or test.

## Install

```bash
npm ci
```

npm may warn that `fsevents` has an install script that isn't approved. That package is optional, and the build and tests pass without it.

## Build

```bash
npm run build
```

This compiles the service to `dist/` and the page to `dist/web/`, then copies `index.html` and `styles.css`. It should exit with code 0 and leave `dist/main.js` and `dist/web/index.html` in place.

## Check everything

```bash
npm run verify
```

This is the recorded verification command. It runs the type check, ESLint and Prettier, all tests with the coverage floor, the speed test, the build, the restart check and the process check. It stops at the first failure.

## Run

```bash
npm start
```

The settings are `HOST` (default `127.0.0.1`), `PORT` (`3000`) and `TODO_DATA_FILE` (`./data/todos.json`). `README.md` explains each one.

## Infrastructure as code

None. The service runs on one machine from `deploy/todo.service`.

## Troubleshooting

| What you see | What to do |
|---|---|
| ESLint or the build fails on an older Node | Use Node 22.13 or later |
| The port is already in use | Set another `PORT`, or stop the other service |
| The data file is in use by another process | Only one service may use a data file. Stop the other one, or set another `TODO_DATA_FILE` |
| The data file is corrupt at startup | The service leaves it unchanged. Fix it or restore a copy |
| The speed test fails on a busy machine | Close heavy programs and run `npx vitest run src/api/perf.test.ts` again. Don't raise the limit |
