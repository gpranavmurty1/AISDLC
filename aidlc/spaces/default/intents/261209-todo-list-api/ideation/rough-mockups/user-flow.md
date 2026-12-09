# User Flows — Team Todo List

Flows for the one-page web page in scope (`ideation/scope-definition/scope-document.md`, backlog B1–B7), used daily by the team on one shared list (`ideation/intent-capture/intent-statement.md`). Screens refer to `wireframes.md`.

## Core flow (happy path)

```
[Open page] --> [See shared list] --> [Type todo + Add] --> [Todo appears in list]
                                                                  |
                                                                  v
                                                     [Tick box] --> [Shown crossed out]
```

<!-- Text fallback: open the page, see the shared list, type a todo and press Add, the todo appears; tick its box and it is shown crossed out. -->

```
Flow: Add a todo
Persona: Team member
Trigger: Wants to note something to do
Steps:
  1. List (Screen 1 or 1a) -> types in "New todo", presses Enter or Add -> todo appears at the end of the list, field clears
Success outcome: The new todo is on the shared list for everyone
Error paths:
  - Empty text -> Add explains a todo needs text -> type text
  - List can't be reached -> error message (Screen 1d) -> Try again

Flow: Complete a todo
Persona: Team member
Trigger: Finished a task
Steps:
  1. List -> ticks the row's box -> row shows crossed out and "done"
Success outcome: The todo stays in place, marked done (Q2)
Error paths:
  - Save fails -> tick is undone and an error says so -> Try again

Flow: Edit a todo
Persona: Team member
Trigger: Wording needs a fix
Steps:
  1. List -> Edit -> row becomes a field (Screen 1b)
  2. Field -> changes text, Enter or Save -> row shows new text
Success outcome: Updated text on the shared list
Error paths:
  - Escape or Cancel -> original text kept
  - Empty text -> Save explains a todo needs text

Flow: Delete a todo
Persona: Team member
Trigger: Todo no longer needed
Steps:
  1. List -> Delete -> "Delete this todo?" dialog (Screen 1c)
  2. Dialog -> Delete -> todo removed from list
Success outcome: The todo is gone for everyone
Error paths:
  - Cancel or Escape -> nothing changes (Q3)
```

## Assumptions & Open Questions

- New todos go to the end of the list. [assumption]
- If two people change the same list, each sees the other's changes the next time the page loads; live updating is not part of this version. [assumption]
