<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

- 2026-12-09T13:45:00Z — Gave U1 the read-only done-row display (BR6.6) to close Units Generation R-01; U2 adds row controls only.
- 2026-12-09T13:45:00Z — Chose HOST default 127.0.0.1 so a fresh checkout isn't exposed; NFR4 met by setting HOST.

- 2026-12-09T14:55:00Z — After review 1 (READY, 2 Major): made TodoDomain the only owner of the text rule (notFound, then todoDone, then textInvalid) and gave C2's change function a ChangeResult carrying the new list; also closed the minor findings (405, static files, folder flush, port in use, shutdown, timeout reload, HOST hint).

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
