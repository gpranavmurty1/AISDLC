# Performance Design — U1 `u1-walking-skeleton`

This design meets NFR1.1–NFR1.4 and NFR2.1 from `construction/u1-walking-skeleton/nfr-requirements/performance-requirements.md`. It works within the workflows in `construction/u1-walking-skeleton/functional-design/functional-spec.md` and the tech choices in `construction/u1-walking-skeleton/nfr-requirements/tech-stack-decisions.md`.

## Decisions

| Concern | Design | Requirement |
|---|---|---|
| Reads | TodoDomain holds the current list in memory as an immutable array. `list()` returns it with no copy and no disk access, and never waits on the change queue. HttpApi serialises it once per request. | NFR1.1, NFR2.1 |
| Writes | One queued change at a time. A save is a single `writeFile` of the whole list (about 60 KB at 200 todos), then `fsync`, `rename`, and a folder `fsync`. That costs a few milliseconds on a local disk. | NFR1.2 |
| Caching | None needed: the in-memory list is the cache, and the file is the source on startup only. | NFR1.1 |
| Page | One `GET /api/todos` on load. The list is rendered in one pass with a `DocumentFragment`, and an add appends one row with no reload. Static files are sent with `Cache-Control: no-cache` and an ETag, so reloads revalidate cheaply. | NFR1.3, NFR1.4 |
| Payload | JSON only, with no compression: 60 KB on an internal network is negligible. | NFR1.3 |

## Performance test

```text
seed 200 todos via the data file -> start the server on port 0
warm up: 1 list + 1 create
time 20 x GET /api/todos and 20 x POST /api/todos
assert median(list) <= 200 ms and median(create) <= 200 ms
```

The test lives in `src/api/perf.test.ts` and runs inside `npm run verify`.
