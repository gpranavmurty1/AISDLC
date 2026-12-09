# Wireframes — Team Todo List (rough)

Low-fidelity sketches of the one web page in scope (`ideation/scope-definition/scope-document.md`, backlog item B7). Covers create, list, complete, edit and delete (B1, B2, B4–B6) on one shared list, as described in the intent statement (`ideation/intent-capture/intent-statement.md`). Desktop only, plain look. [Q1][Q4][Q6]

## Information Architecture

```
Team Todos (single page)
 +-- Add box          (create)
 +-- Shared list      (list)
      +-- Row: [ ] text   [Edit] [Delete]   (complete / edit / delete)
```

<!-- Text fallback: a single page titled Team Todos with an add box at the top and the shared list below; each row has a tick box, the text, and Edit and Delete buttons. -->

## Screen 1: The list (populated)

```
+------------------------------------------------------------+
| Team Todos                                                  |
+------------------------------------------------------------+
| New todo: [_________________________________]  [ Add ]     |
+------------------------------------------------------------+
| [ ] Write release notes                   [Edit] [Delete]  |
| [x] ~~Book room for Friday demo~~         [Edit] [Delete]  |
| [ ] Review Sam's draft                    [Edit] [Delete]  |
+------------------------------------------------------------+
```

- Completed todos stay where they are, crossed out with a tick; the tick is a real checkbox and the state is also announced as text ("done"), not shown by style alone. [Q2][Q5]
- Ticking the box marks a todo complete. Unticking is not offered, because reopening is out of scope. [Q4 in scope-definition]
- Accessibility: one `h1` "Team Todos"; landmarks `header` and `main`; keyboard entry point is the "New todo" field. [Q5]

## Screen 1a: Empty list

```
+------------------------------------------------------------+
| Team Todos                                                  |
+------------------------------------------------------------+
| New todo: [_________________________________]  [ Add ]     |
+------------------------------------------------------------+
|   No todos yet. Add the first one above.                    |
+------------------------------------------------------------+
```

- Accessibility: same headings and landmarks; focus starts in the "New todo" field.

## Screen 1b: Editing a row

```
| [ ] [Write release notes for v2________]  [Save] [Cancel]  |
```

- Edit turns the row text into a field in place; Enter saves, Escape cancels and returns focus to the Edit button. [Q1][Q5]
- Accessibility: the field is labelled "Edit todo"; no new heading or landmark.

## Screen 1c: Delete confirmation

```
        +-----------------------------------------+
        |  Delete this todo?                      |
        |  "Review Sam's draft"                   |
        |                  [ Cancel ]  [ Delete ] |
        +-----------------------------------------+
```

- A small dialog asks before deleting; Escape or Cancel closes it and returns focus to the row's Delete button. [Q3][Q5]
- Accessibility: dialog titled by an `h2` "Delete this todo?"; focus starts on Cancel and stays inside the dialog while open.

## Screen 1d: Loading and error

```
| Loading todos...                                            |

| ! Couldn't reach the todo list. [ Try again ]               |
```

- Loading shows in place of the list; errors say what happened in plain words and offer "Try again". An empty "New todo" cannot be added (the Add button explains why). [assumption]
- Accessibility: status and error text sit in a polite live region so screen readers announce them; "Try again" is the keyboard entry point on error.

## Assumptions & Open Questions

- Loading, error and empty-text handling follow common practice; the person did not specify them. [assumption]
- No name field is shown; whether a name goes on a todo is still open from Scope Definition (Q8 there). [assumption]
