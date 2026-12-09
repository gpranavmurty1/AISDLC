# Reliability Design — U1 `u1-walking-skeleton`

This design meets NFR6.1–NFR6.7 from `construction/u1-walking-skeleton/nfr-requirements/reliability-requirements.md`. It follows the save, startup and shutdown workflows in `construction/u1-walking-skeleton/functional-design/functional-spec.md`, and C2's failed-save rule in `inception/contract-design/contract-summary.md`.

## Save path (atomic replace)

```text
change(list copy) -> { next, outcome } | { refused }
write <file>.tmp-<rand> (mode 0600) -> fh.sync() -> close
rename tmp -> <file> -> fsync(folder), best effort and ignored where unsupported
on success: swap in-memory list, resolve outcome
on any error: unlink tmp (ignore errors), keep old list, log cause, resolve saveFailed
```

| Concern | Design | Requirement |
|---|---|---|
| Success only after durable save | The queue resolves only after the rename and folder sync. HttpApi answers 201 only from that resolution. | NFR6.1 |
| Crash safety | The rename is atomic on the same filesystem, because the temp file is in the same folder. A crash leaves the old file or the new one, plus at worst a stray temp file, which startup ignores and deletes. | NFR6.2 |
| Failed save isolation | The error is caught inside the queue step. The previous list stays, and the promise chain continues with the next change. | NFR6.3 |
| Startup states | Missing file: an empty list, and the folder is created. Unreadable, non-JSON or invalid file: log `startup` error naming the file and the problem, exit 1, never write. | NFR6.4 |
| Restart check | `npm run verify` starts the built service on a temp data file and creates a todo. It stops the service, starts it again, and asserts the todo is listed. | NFR6.5 |
| Shutdown | On SIGINT or SIGTERM: `server.close()` (no new connections), mark the queue closed (queued changes resolve saveFailed "shutting down"), await the change in progress up to 5 s, remove the lock, then exit 0. A second signal exits at once. | NFR6.6 |
| Listen failures | `server.on('error')` handles `EADDRINUSE` and `EACCES`: log the error with host and port, remove the lock, exit 1. An invalid PORT is rejected before listening. | NFR6.7 |

## Startup order

1. Parse and validate configuration (HOST, PORT, TODO_DATA_FILE).
2. Create the data folder if it is missing (`mkdir` with `recursive`).
3. Take the lock file (see scalability-design.md).
4. Remove stray temp files, then load and validate the data file.
5. Listen.
6. Log `startup`.

A failure at any step after step 3 removes the lock before exiting 1. When step 3 refuses because another live copy holds the lock, the process exits 1 without touching that lock.

## Retries and fallbacks

- The service never retries a failed save automatically. The person sees "Couldn't save" and retries, and the page never retries on its own (contract C1).
- There are no circuit breakers: the service has no outbound calls. Backup and recovery are manual, by copying the data file.
