# Reliability Design — U2 `u2-change-todos`

This design meets NFR6.8–NFR6.12 from `construction/u2-change-todos/nfr-requirements/reliability-requirements.md`. It follows the workflows in `construction/u2-change-todos/functional-design/functional-spec.md` and C2's failed-save rule in `inception/contract-design/contract-summary.md`. U1's save path, startup and shutdown are unchanged.

## Service

```text
change(list copy) -> { refused } | { unchanged: outcome } | { next, outcome }
refused or unchanged: resolve at once, save nothing
next: save, then swap the list in, then resolve   (U1's path, as is)
```

| Concern | Design | Requirement |
|---|---|---|
| Durable changes | HttpApi answers 200 or 204 only once the queue resolves, which is after the save. | NFR6.8 |
| Failed saves | U1's queue step keeps the old list and carries on. U2's changes never modify a todo object in place: they build a new one, so the old list really is the old list. | NFR6.9 |
| Nothing to save | `unchanged` returns before the store is called. | NFR6.10 |
| Repeats | Complete and edit give the same result when repeated. A repeated delete finds nothing and answers 404. | NFR6.12 |
| Restart check | `scripts/restart-check.mjs` adds four todos, completes one, edits one and deletes one, restarts the service, and compares the whole list. | NFR6.8 |

## Page: keeping typed text

The page holds the open edit in one place (todo id, the text it started from, the typed text, the message), apart from the rows. Redrawing the list can't lose it.

| What happens | What the page does | Requirement |
|---|---|---|
| The page or the service refuses the text, or the save fails | The edit stays open with the text and a message. | NFR6.11 |
| The list reloads and the todo is still there and not done | Its row opens in edit mode again from the stored edit. | NFR6.11 |
| The list reloads and the todo is gone or done | The edit ends, and the banner shows the typed text. | NFR6.11 |
| The save answers 404 or 409 and the reload then fails | The load error view shows, with the banner and the typed text above it. The banner is outside the list and the error view, so neither hides it. | NFR6.11 |

## Page: a save with no clear answer

After a timeout or a lost connection, the page can't tell whether the edit was saved. The text the edit started from may no longer be what the service holds. Until a save gets an answer from the service, the page treats that edit as uncertain:
- **Save always sends**, even if the typed text is back to what it was at the start. The shortcut for unchanged text would otherwise leave the wrong text saved.
- **Cancel and Escape reload the list** after closing the edit, so the row shows what the service really holds. If the reload fails, the load error view shows.

This adds to BR9.2, which covers the normal case, where nothing was sent.

When a tick times out, the reloaded list decides what the row shows: a done row if the complete was saved, otherwise the row as it was with the banner (BR9.9). In the functional design's row diagram, `Reloading` covers both.

## Page: answers arriving out of order

- The page keeps the ids of todos with a change running. A row drawn again by a reload stays disabled while its id is there, so nothing can be sent twice.
- An answer that arrives during a reload waits until the new list is shown, and is then applied by id. If the reload fails, the answer is dropped, because "Try again" fetches the current list.

## Retries and recovery

Nothing is retried automatically. Deleting is permanent; the way back is a copy of the data file.
