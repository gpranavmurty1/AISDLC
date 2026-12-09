# Scalability Design — U1 `u1-walking-skeleton`

This design meets NFR2.2–NFR2.4 from `construction/u1-walking-skeleton/nfr-requirements/scalability-requirements.md`. It relies on the change queue in `construction/u1-walking-skeleton/functional-design/functional-spec.md` and contract C2 in `inception/contract-design/contract-summary.md`.

| Concern | Design | Requirement |
|---|---|---|
| Scaling model | Vertical only: one process, one file. No load balancer, no partitioning. | NFR2.4 |
| Single writer | At startup the service creates `<data file>.lock` with the `wx` flag (exclusive create) and writes its process id into it. If the lock exists and that process is alive (`process.kill(pid, 0)` succeeds), startup exits with "another copy is using <file>". If that process is dead, the lock is reclaimed and an `error` event with `operation: "startup"` is logged (only the info and error levels are used). The lock is removed on a clean shutdown. [Q1] | NFR2.4 |
| Concurrent people | Node's event loop serves reads concurrently. Writes are serialised by the queue, a promise chain that holds at most 100 waiting changes. Change 101 is refused at once with SAVE_FAILED, and the cause "busy" is logged. | NFR2.3 |
| Data growth | The whole-file save is linear in size. At 1,000 todos the file is under 400 KB, and a save stays in single-digit milliseconds. | NFR2.2 |

## Capacity thresholds

- Above 1,000 todos, or about 50 changes a second sustained, the design limits are reached. The next step would be a new piece of work, since a database is outside the project rules. No auto-scaling.
