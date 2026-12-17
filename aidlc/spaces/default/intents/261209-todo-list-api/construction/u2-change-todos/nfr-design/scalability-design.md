# Scalability Design — U2 `u2-change-todos`

This design meets NFR2.6 from `construction/u2-change-todos/nfr-requirements/scalability-requirements.md`. It follows the "Two people at once" table in `construction/u2-change-todos/functional-design/functional-spec.md` and contract C2 in `inception/contract-design/contract-summary.md`.

| Concern | Design | Requirement |
|---|---|---|
| Several changes at once | Complete, edit and delete go through `TodoDomain.enqueue`, the queue that adds already use. Each one looks up its todo when its turn comes, never before it is queued, so it always decides on the current list. | NFR2.6 |
| Queue limit | The limit of 100 waiting changes covers adds, completes, edits and deletes together. Nothing new is needed. | NFR2.6 |
| Scaling model | Unchanged from U1: one process, one data file, one lock. | — |

## Concurrency test

An API test seeds todos and sends 20 mixed completes, edits and deletes together, several of them for the same todo. It checks that:
- every answer is one C1 allows for that endpoint;
- each todo's final state fits some order of the answers given: a deleted todo is gone, a todo whose complete succeeded and wasn't deleted is done, and an edited todo holds one of the texts that was accepted;
- loading the data file again gives exactly the list the service returns.

There are no new capacity thresholds.
