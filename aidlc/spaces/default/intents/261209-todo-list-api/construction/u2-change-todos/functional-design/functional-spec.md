# Functional Specification — U2 `u2-change-todos`

U2 lets people change todos that already exist. It implements US1.3 (complete), US1.4 (edit) and US1.5 (delete) from `inception/user-stories/stories.md`, as assigned in `inception/units-generation/unit-of-work-story-map.md` and described in `inception/units-generation/unit-of-work.md`. It extends the building blocks in `inception/domain-design/components.md`, adds U2's part of contracts C1 and C2 in `inception/contract-design/contract-summary.md`, and satisfies the requirements in `inception/requirements-analysis/requirements.md`. Data shape is in `entities.md` and decisions are in `rules.md`. This file is the source of truth for workflows and state transitions.

U2 builds on U1. Startup, loading, saving, listing, adding and the change queue work as U1's design says, and U1's rules (BR1.1–BR6.6) still apply.

## Workflows

### W5 — Complete a todo (US1.3)

1. The person ticks the box of a todo that isn't done. The page disables the row's controls (BR9.6).
2. The page sends `POST /api/todos/{id}/complete` with a 10-second timeout.
3. HttpApi runs the request checks (BR8.2) and passes the id to TodoDomain.
4. TodoDomain queues the change (BR7.5). On its turn it finds the todo (BR7.4) and then:
   - refuses with notFound, or
   - returns the todo unchanged if it is already done, without saving, or
   - marks it done on a copy of the list, saves, and swaps the copy in (BR7.1, BR3.2).
5. HttpApi answers 200 with the todo, 404 or 500 (BR8.1).
6. The page acts on the answer:
   - 200: shows the done row, announces "Todo completed", and moves focus to the row's Delete button (BR9.6).
   - 404, or no answer in time: reloads the list and shows what happened (BR9.9).
   - Anything else: unticks the box and shows the banner (BR9.6).

### W6 — Edit a todo's text (US1.4)

1. The person presses Edit on a todo that isn't done. The row becomes a field with Save and Cancel, and the other rows' controls are disabled (BR9.1).
2. Cancel or Escape puts the old text back and sends nothing (BR9.2).
3. On Enter or Save, the page checks the text (BR9.3). Text that breaks the rule shows a message under the field. Unchanged text closes the edit and sends nothing (BR9.2).
4. The page sends `PATCH /api/todos/{id} { text }` with a 10-second timeout. The field is read-only meanwhile.
5. HttpApi runs the request checks, including the body's size and shape (BR8.2).
6. TodoDomain queues the change. On its turn it checks that the todo exists, then that it isn't done, then the text (BR7.2), and saves.
7. HttpApi answers 200 with the todo, 400, 404, 409 or 500 (BR8.1).
8. The page acts on the answer:
   - 200: shows the returned text, announces "Todo updated", and moves focus to the row's Edit button (BR9.2).
   - 404 or 409: closes the edit, reloads the list, and shows the banner with the typed text (BR9.4).
   - Anything else, or no answer in time: keeps the edit open with a message under the field (BR9.3).

### W7 — Delete a todo (US1.5)

1. The person presses Delete on any todo. The dialog opens with the todo's text and focus on Cancel (BR9.7).
2. Cancel or Escape closes it and returns focus to the row's Delete button.
3. On confirm, the page sends `DELETE /api/todos/{id}` with a 10-second timeout. The dialog stays open and does nothing until the answer comes.
4. HttpApi runs the request checks (BR8.2). TodoDomain queues the change, and on its turn refuses with notFound or removes the todo and saves (BR7.3).
5. HttpApi answers 204 with no body, 404 or 500 (BR8.1).
6. The page closes the dialog and acts on the answer:
   - 204: removes the row, announces "Todo deleted", and moves focus to "New todo" (BR9.7).
   - 404, or no answer in time: reloads the list and shows what happened (BR9.9).
   - Anything else: keeps the row and shows the banner (BR9.8).

### W8 — The list reloads while an edit is open

This happens when an add times out (BR6.4), because adding stays available during an edit.

1. The page keeps the open edit's todo id, typed text and message, and reloads the list.
2. If the todo is still listed and not done, its row opens in edit mode again with the same text (BR9.5).
3. If it is gone or done, the edit ends with the banner showing the typed text (BR9.4, BR9.5). The message about the failed add still shows under the "New todo" field.
4. If the reload fails, the load error view shows. "Try again" goes back to step 1.

### Two people at once

| First change | Second change, same todo | Result |
|---|---|---|
| Edit | Edit | Both succeed; the later text stays (AC1.4.5) |
| Complete | Complete | Both succeed; the todo is done (AC1.3.2) |
| Edit | Complete | Both succeed; done, with the edited text |
| Complete | Edit | The edit is refused with TODO_DONE (BR9.4) |
| Delete | Any change | The second is refused with NOT_FOUND |

## State transitions

### Todo

```mermaid
stateDiagram-v2
  [*] --> NotDone: added (U1)
  NotDone --> NotDone: edited
  NotDone --> Done: completed
  Done --> Done: completed again (no change)
  NotDone --> [*]: deleted
  Done --> [*]: deleted
```

### Row on the page

```mermaid
stateDiagram-v2
  [*] --> Idle: not done
  [*] --> DoneRow: done
  Idle --> Completing: tick
  Completing --> DoneRow: 200
  Completing --> Idle: failed (banner)
  Completing --> Reloading: 404 or no answer
  Idle --> Editing: Edit
  Editing --> Idle: Cancel, Escape or unchanged text
  Editing --> Editing: text refused by the page
  Editing --> SavingEdit: Save or Enter
  SavingEdit --> Idle: 200
  SavingEdit --> Editing: 400, 500 or no answer (message under field)
  SavingEdit --> Reloading: 404 or 409 (banner with typed text)
  Reloading --> [*]: rows drawn again from the new list
```

### Delete dialog

```mermaid
stateDiagram-v2
  [*] --> Open: Delete pressed
  Open --> Closed: Cancel or Escape
  Open --> Deleting: confirmed
  Deleting --> Closed: 204 (row removed)
  Deleting --> Closed: failed (banner, row kept)
  Deleting --> Closed: 404 or no answer (list reloaded)
  Closed --> [*]
```

Text fallback for the three diagrams:
- Todo: a todo starts not done. Editing keeps it not done. Completing makes it done, and completing again changes nothing. It can be deleted in either state, and it never goes from done back to not done.
- Row: a row that isn't done can be ticked or edited. Ticking ends as a done row, or back as it was with a banner. An edit goes back to the row on Cancel, unchanged text or a successful save, and stays open on refused text or a failed save. When the todo is gone, or was completed during an edit, the list reloads and the rows are drawn again.
- Dialog: it opens on Delete and closes on Cancel, Escape, or when the delete request ends in any way.

## Page parts built in U2

| Part (from `inception/refined-mockups/interaction-spec.md`) | U2 scope |
|---|---|
| TodoRow | Tick box, Edit and Delete for todos that aren't done; Delete only for done todos; edit mode with Save, Cancel and a message under the field |
| ConfirmDeleteDialog | Title, todo text, Cancel and Delete |
| ErrorBanner | Alert region above the list for failed changes and todos that no longer exist |
| StatusRegion | U1's region also announces "Todo completed", "Todo updated" and "Todo deleted" |

## Entity relationship view (derived from `entities.md`)

```mermaid
erDiagram
  TODOLIST ||--o{ TODO : contains
  OPENEDIT |o--|| TODO : "edits (page only)"
  TODO {
    string id
    string text
    boolean done
    string createdAt
  }
  OPENEDIT {
    string todoId
    string originalText
    string typedText
  }
```

Text fallback: the list contains todos, and a page has at most one open edit, which refers to one todo.

## Rules summary (derived from `rules.md`)

- **Changes:** completing is one-way and repeatable, editing needs a todo that isn't done, and any todo can be deleted (BR7.1–BR7.3).
- **Ids and order:** an unknown id is "not found", and changes run one at a time, so the later one wins (BR7.4, BR7.5).
- **API:** C1's three endpoints, with U1's request checks (BR8.1, BR8.2).
- **Editing on the page:** one edit at a time, text kept on any failure and across reloads (BR9.1–BR9.5).
- **Completing and deleting on the page:** the row changes only after the service answers, delete asks first, and failures show a banner (BR9.6–BR9.9).
- **Across the page:** safe order of answers, one banner, and full keyboard and screen reader use (BR9.10–BR9.12).

## Additions to the contracts

Both are additive, as the contract ownership rules allow:
- **C1:** the 403 cross-site refusal (already in force for adding in U1) applies to U2's endpoints, and complete and delete can answer 413 (BR8.2).
- **C2:** ChangeResult gains `{ unchanged: Outcome }` (BR7.5). U1's two existing forms keep their meaning.

## Assumptions & Open Questions

- While a delete is running, Cancel and Escape do nothing, because the request can't be taken back. `interaction-spec.md` only says Delete is disabled. [assumption]
- After a todo is ticked, focus goes to its Delete button. No earlier document says where it goes. [assumption]
- Saving an edit without changing the text sends nothing. If someone else changed the text meanwhile, their version stays. [assumption]
- An edit saves over a change someone else made while the field was open, without a warning. FR8.1 says the later change wins. [assumption]
