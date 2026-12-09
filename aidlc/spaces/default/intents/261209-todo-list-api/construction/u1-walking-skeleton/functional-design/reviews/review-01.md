## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-09T14:40:56Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261209-todo-list-api/construction/u1-walking-skeleton/functional-design/functional-spec.md > W3 step 4-5 and "Change in the queue" diagram; rules.md > BR2.3, BR3.1 | The text rule (BR1.1) is checked in two places. W3 and BR2.3 have HttpApi refuse bad text before the change is queued. The queue diagram and contract C2 (`create(text): Outcome` with `textInvalid`) have TodoDomain refuse it while applying. This matters for U2, which inherits the same order: if HttpApi checks text first, a PATCH with bad text on an unknown or done todo returns 400 TEXT_INVALID, whereas if the domain checks it, the same request returns 404 or 409. U2's contract is not told which. | State one owner for the text rule. Preferably the domain owns it, and HttpApi checks only shape (BR2.2). Then record the precedence between NOT_FOUND, TODO_DONE and TEXT_INVALID in BR2.3 so U2 inherits it. Alternatively keep HttpApi as the owner and remove the Refused path from the queue diagram. | New |
| R-02 | Major | aidlc/spaces/default/intents/261209-todo-list-api/construction/u1-walking-skeleton/functional-design/rules.md > BR3.1; contract-summary.md > C2 `enqueue(change: (list: Todo[]) => Outcome)` | BR3.1 says a change returns "either a refusal or the new list plus its result". C2, which U1 owns and U2 builds on, types a change as `(list) => Outcome`. `Outcome.ok` carries only an optional `todo` and no new list. As written, the queue cannot learn the list it must save. U2's `complete`, `edit` and `remove` will be written against C2 and so against the wrong shape. | Align the two. Either define the change result in this design as `{ outcome, newList? }` and record it as a C2 clarification for U2 to extend, or state how the queue derives the new list from the `(list) => Outcome` signature. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261209-todo-list-api/construction/u1-walking-skeleton/functional-design/rules.md > BR2.4 | The 405 response uses code `BAD_REQUEST` and an `Allow` header. C1 lists no 405 response, and the error `code` enum has no method-not-allowed value. | Add 405 to C1 as an additive note, or fold wrong-method into 404 NOT_FOUND. Record the choice. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261209-todo-list-api/construction/u1-walking-skeleton/functional-design/functional-spec.md > W1 step 4, "Page parts built in U1" | HttpApi serves the page's static files, but no rule covers it: which directory, path-traversal refusal, behaviour for missing files, or whether `/api/*` stays reserved. A static handler is a common source of file-disclosure bugs. | Add a rule saying files are served only from the fixed page folder, paths that escape it get 404, and `/api` is never served as a file. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261209-todo-list-api/construction/u1-walking-skeleton/functional-design/rules.md > BR4.3, BR5.1; functional-spec.md > W1, W4 | Three robustness points are not covered. (a) The save flushes the temp file but does not sync the folder after the rename, so NFR6 ("no accepted change lost on a crash after success") is only mostly met. (b) A listen failure such as a port already in use is not in W1. (c) Shutdown behaviour while a save is in flight is not defined. | Add folder sync to BR4.3, or record it as an accepted risk. Treat a listen error like a bad configuration (exit non-zero with a message). State that on a stop signal the in-flight change finishes before exit. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261209-todo-list-api/construction/u1-walking-skeleton/functional-design/functional-spec.md > "List area on the page" diagram | The diagram has no transition for the reload after an add timeout (BR6.4). It also has no Populated-to-Loading or Populated-to-LoadError path, and no case where a reload that follows an add timeout fails. | Add the reload transitions and say what the page shows when that reload fails. | New |
| R-07 | Minor | aidlc/spaces/default/intents/261209-todo-list-api/construction/u1-walking-skeleton/functional-design/functional-spec.md > Assumptions & Open Questions (HOST default) | HOST defaults to 127.0.0.1. NFR4 and AC1.2.4 expect the service to be reachable on the internal network. The assumption is documented, but nothing requires the README step or a startup hint when the host is loopback. | Keep the default, and add a testable startup-log hint (or a README acceptance item) so the requirement is not missed. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| none listed for this stage | n/a | I checked by hand that every AC in `traceability.json` (AC1.1.1-6, AC1.2.1-5, AC1.6.1-6) appears in `stories.md` and maps to existing rules BR1.1-BR6.6. FR and NFR references resolve in `requirements.md`. C1 and C2 references resolve in `contract-summary.md`. No gaps found. |

### Summary

The design is implementable and traces every U1 acceptance criterion to a rule. Two Major issues remain, both about U2 inheriting an ambiguous contract: who owns the text check and how it orders against not-found and done-todo errors, and a mismatch between the queue's change result in BR3.1 and C2's `enqueue` type. With two Major findings the verdict is READY, but both should be settled before Code Generation.
