# Performance Design — U2 `u2-change-todos`

This design meets NFR1.5, NFR1.6 and NFR2.5 from `construction/u2-change-todos/nfr-requirements/performance-requirements.md`. It works within the workflows in `construction/u2-change-todos/functional-design/functional-spec.md` and the tech choices in `construction/u2-change-todos/nfr-requirements/tech-stack-decisions.md`. U1's performance design stays in force.

| Concern | Design | Requirement |
|---|---|---|
| Finding a todo | A scan of the in-memory list by id. At 200 to 1,000 todos this takes far less than a millisecond, so there is no index to keep in step. | NFR1.5 |
| Saving | One whole-file save per change, through U1's save path. | NFR1.5 |
| Changes that change nothing | The `unchanged` result skips the save (reliability-design.md). | NFR1.5 |
| Page update | Replace, or remove, the one row the answer is about. The list reloads only in the cases the functional design names. | NFR1.6 |
| 200 rows with controls | Rows are built in one `DocumentFragment`, as in U1. Opening or closing an edit switches the other rows' controls on or off in one pass, with no redraw. | NFR2.5 |

There is no caching, pooling or background work: the in-memory list is the cache.

## Performance test

`src/api/perf.test.ts` gains three timed calls after the existing two:

```text
seed 200 todos, half of them not done
time list and create as today (the list grows to 221)
1 warm-up + 20 timed: complete, each on a different todo that isn't done
1 warm-up + 20 timed: edit, each with new text on a different todo that isn't done
1 warm-up + 20 timed: delete, each on a different todo (the list shrinks to 200)
assert each median <= 200 ms
```

The seeded list has 100 todos that aren't done, and complete and edit use 42 of them, so every timed call saves. The list never drops below 200.
