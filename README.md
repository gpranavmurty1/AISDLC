# Team Todos

A shared todo list for one team. A small Node.js service serves a plain web page and a JSON API, and
keeps the list in one local JSON file. People can see the list, add todos, tick them off, edit their
text and delete them. Everything survives a restart.

- Ticking a todo off is one-way: a done todo can be deleted, but not edited or reopened.
- If two people change the same todo, the later change wins. Reload the page to see what others did.

## Run it

You need Node.js 22.13 or later.

```bash
npm ci
npm run build
npm start
```

Open <http://127.0.0.1:3000>. Stop the service with Ctrl-C; a save in progress finishes first.

## Settings

| Variable         | Default             | What it sets                                    |
| ---------------- | ------------------- | ----------------------------------------------- |
| `HOST`           | `127.0.0.1`         | Address to listen on                            |
| `PORT`           | `3000`              | Port to listen on, 1 to 65535                   |
| `TODO_DATA_FILE` | `./data/todos.json` | The data file; its folder is created if missing |

By default only your own machine can reach the service. To share it on the network:

```bash
HOST=0.0.0.0 npm start
```

**There is no sign-in.** Anyone who can reach the service can read, change and delete every todo,
over plain HTTP. The team has accepted this risk for an internal network. Don't expose the service to
the internet.

**Deleting can't be undone.** The only way back is a copy of the data file, so
[keep one](#the-data-file) if the list matters. Restoring it also undoes every later change.

## Use the API from a script

| Request                              | Answer                                                |
| ------------------------------------ | ----------------------------------------------------- |
| `GET /api/todos`                     | `200` with `{ "todos": [...] }`, oldest first         |
| `POST /api/todos` `{ "text" }`       | `201` with the new todo; text is 1 to 200 characters  |
| `POST /api/todos/{id}/complete`      | `200` with the done todo, also if it was done already |
| `PATCH /api/todos/{id}` `{ "text" }` | `200` with the changed todo; `409` if it is done      |
| `DELETE /api/todos/{id}`             | `204` with no body; works for done and not-done todos |

An id that isn't on the list gives `404`.

Changes must carry an `Origin` header that matches the service's address. This stops other websites
from changing the list through a teammate's browser.

```bash
curl http://127.0.0.1:3000/api/todos

curl -X POST http://127.0.0.1:3000/api/todos \
  -H "Origin: http://127.0.0.1:3000" \
  -H "Content-Type: application/json" \
  -d '{"text":"Book a room"}'

# Use an id from the list
TODO=http://127.0.0.1:3000/api/todos/<id>
curl -X PATCH "$TODO" \
  -H "Origin: http://127.0.0.1:3000" \
  -H "Content-Type: application/json" \
  -d '{"text":"Book the big room"}'
curl -X POST "$TODO/complete" -H "Origin: http://127.0.0.1:3000"
curl -X DELETE "$TODO" -H "Origin: http://127.0.0.1:3000"
```

Errors look like `{ "error": { "code": "TEXT_INVALID", "message": "..." } }`.

## The data file

- **One process per file.** The service creates `<data file>.lock` while it runs, and a second copy
  refuses to start on the same file. A lock left by a crash is taken over at the next start.
- **Backup:** copy the data file. Saves replace the file in one step, so a copy is never half
  written. To restore, stop the service, put the copy back and start it again.
- **Bad file:** if the file isn't a valid todo list, the service names it, exits and leaves it
  unchanged. Fix it or restore a copy.

## Logs

The service writes one JSON object per line to standard output: `startup`, `request`, `error` and
`shutdown`. Todo text is never logged. Each answer's `X-Request-Id` header matches the `requestId` in
the log. For example, to see server errors:

```bash
npm start --silent | jq 'select(.event == "request" and .status >= 500)'
```

## Update and roll back

To update, back up the data file, then:

```bash
git pull
npm ci
npm run build
```

Restart the service, then check that `curl -fsS http://127.0.0.1:3000/api/todos` answers and that the
`startup` log line shows the `todoCount` you expect.

To roll back, run `git checkout <previous main commit>`, then `npm ci` and `npm run build`, and
restart. The data file needs no change.

## Run it under systemd

This is optional, for an internal Linux machine. Edit `WorkingDirectory` and `User` in
`deploy/todo.service`, build the service in that folder, then:

```bash
sudo cp deploy/todo.service /etc/systemd/system/todo.service
sudo systemctl enable --now todo
journalctl -u todo -o cat
```

The unit sets `HOST=0.0.0.0`, so it is reachable from the network.

## Develop

| Command          | What it does                                                                                 |
| ---------------- | -------------------------------------------------------------------------------------------- |
| `npm test`       | Runs all the tests                                                                           |
| `npm run lint`   | Checks lint rules and formatting                                                             |
| `npm run format` | Fixes formatting                                                                             |
| `npm run verify` | Type check, lint, tests with coverage, speed test, build, restart check and start/stop check |

`npm run verify` must pass before a merge. It fails below 80% line coverage, or if listing, adding,
completing, editing or deleting takes more than 200 ms (median) with 200 todos stored. Tests sit
beside the code they test. A test file for the page starts with `// @vitest-environment happy-dom`.

| Folder         | What's in it                                                 |
| -------------- | ------------------------------------------------------------ |
| `src/domain/`  | The todo rules and the queue that applies changes one by one |
| `src/storage/` | Loading and saving the data file, and its lock               |
| `src/api/`     | The HTTP API and page file serving                           |
| `src/web/`     | The page                                                     |
| `src/main.ts`  | Startup and shutdown                                         |

### Where each story is built

| Story                            | Code                                                                                | Tests                                                                                           |
| -------------------------------- | ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| US1.1 Add a todo                 | `src/domain/`, `src/api/`, `src/web/app.ts`                                         | `todo.test.ts`, `todoDomain.test.ts`, `api.test.ts`, `app.test.ts`                              |
| US1.2 See the shared list        | `src/domain/todoDomain.ts`, `src/api/`, `src/web/page.ts`, `src/web/row.ts`         | `todoDomain.test.ts`, `api.test.ts`, `perf.test.ts`, `app.test.ts`                              |
| US1.3 Complete a todo            | `src/domain/todoDomain.ts`, `src/api/`, `src/web/app.ts`, `src/web/row.ts`          | `todoDomain.test.ts`, `api.test.ts`, `perf.test.ts`, `app.test.ts`, `scripts/restart-check.mjs` |
| US1.4 Edit a todo's text         | `src/domain/todoDomain.ts`, `src/api/`, `src/web/editFlow.ts`, `src/web/row.ts`     | `todoDomain.test.ts`, `api.test.ts`, `perf.test.ts`, `app.test.ts`, `scripts/restart-check.mjs` |
| US1.5 Delete a todo              | `src/domain/todoDomain.ts`, `src/api/`, `src/web/app.ts`, `src/web/deleteDialog.ts` | `todoDomain.test.ts`, `api.test.ts`, `perf.test.ts`, `app.test.ts`, `scripts/restart-check.mjs` |
| US1.6 Keep todos across restarts | `src/storage/`, `src/config.ts`, `src/main.ts`                                      | `fileStore.test.ts`, `lock.test.ts`, `scripts/restart-check.mjs`, `scripts/process-check.mjs`   |
