# Reliability Requirements — U1 `u1-walking-skeleton`

Derived from NFR6 in `inception/requirements-analysis/requirements.md`, the save and startup rules in `construction/u1-walking-skeleton/functional-design/rules.md` (BR3.2, BR4.1–BR4.4), the startup and shutdown workflow in `construction/u1-walking-skeleton/functional-design/functional-spec.md`, and contract C2's "a failed save rejects only that change" rule in `inception/contract-design/contract-summary.md`.

| ID | Requirement | Rule | Check |
|---|---|---|---|
| NFR6.1 | No change is reported as successful before the new list is on disk. | BR3.2 | Domain test with a storage fake that fails |
| NFR6.2 | A crash during a save leaves either the old or the new file, never a partial one: temp file, flush, rename, then folder flush. | BR4.3 | Storage test that interrupts before the rename and asserts the old file is intact |
| NFR6.3 | A failed save keeps the previous in-memory list, answers SAVE_FAILED, and the next queued change still runs. | BR3.2 | Domain test |
| NFR6.4 | A missing data file starts an empty list. A corrupt or invalid one stops startup with a clear message and is never overwritten. | BR4.1, BR4.2, BR4.4 | Startup tests |
| NFR6.5 | Every todo that got a 201 is listed again after a restart. | W4 | The skeleton verification (`npm run verify`) |
| NFR6.6 | On SIGINT or SIGTERM: stop accepting new connections; let the change in progress finish its save, up to 5 seconds, then exit anyway (the rename makes a cut-off save safe, NFR6.2); answer queued changes that have not started with 500 SAVE_FAILED (cause "shutting down" in the log), keeping to C1's error codes. | W1 step 7 | Integration test sending SIGTERM during a slow save fake |
| NFR6.7 | A port already in use, or an invalid PORT, exits with a non-zero code and a message. | BR5.1, W1 step 5 | Startup tests |

## Availability and recovery

- There is no availability target. The service runs on demand on one internal machine.
- Backup is manual: copy the data file. Recovery means restoring a copy and restarting. Rollback of code means checking out the previous `main` commit, per `team.md`.
