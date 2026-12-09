# Mockups — Team Todo List (refined)

Mid-fidelity mockups of the one page, refined from the rough wireframes (`ideation/rough-mockups/wireframes.md`) using the six user stories (`inception/user-stories/stories.md`) and the requirements (`inception/requirements-analysis/requirements.md`). Layout: a centred column about 640 px wide, desktop only, plain look [Q1]. Row actions are text buttons [Q2]. Successful actions show no visible message, only a screen-reader status [Q3].

## Screen A — Populated list (US1.1, US1.2, US1.3, US1.4, US1.5)

```
                +--------------------------------------------------+
                |  Team Todos                                   h1 |
                |                                                  |
                |  New todo                                        |
                |  [______________________________________] [ Add ]|
                |  (inline message area, empty)                    |
                |                                                  |
                |  [ ] Write release notes          [Edit] [Delete]|
                |  [x] ~~Book room for Friday demo~~ (done) [Delete]|
                |  [ ] Review Sam's draft, which has a long        |
                |      description that wraps onto a second line   |
                |                                   [Edit] [Delete]|
                +--------------------------------------------------+
                         <---------- ~640 px ---------->
```

- The "New todo" label sits above the field; Add is the one primary button. [ux-guide: labels above inputs]
- Not-done rows: an enabled tick box, the text, then Edit and Delete. [US1.3, US1.4, US1.5]
- Done rows: a ticked, disabled box, the text crossed out, a visible "(done)" word, and only Delete. [FR7.2][US1.3 AC1.3.1, AC1.3.3][US1.4 AC1.4.4]
- Long text wraps inside the row; buttons stay right-aligned on the last line. [FR7.9]
- Order is the order todos were added; new ones appear at the bottom. [FR1.3][FR2.1]

## Screen B — Empty list (US1.2 AC1.2.2)

```
                |  Team Todos                                      |
                |  New todo                                        |
                |  [______________________________________] [ Add ]|
                |                                                  |
                |  No todos yet. Add the first one above.          |
```

Focus starts in the "New todo" field.

## Screen C — Loading and error (US1.2 AC1.2.3)

```
                |  Loading todos...                                |

                |  ! Couldn't reach the todo list.  [ Try again ]  |
```

The add form stays visible but disabled while loading or after a load error, so nothing is typed into a list that isn't there; "Try again" reloads the list. [FR7.4][assumption]

## Screen D — Inline field error (US1.1 AC1.1.2, AC1.1.3; US1.4 AC1.4.3)

```
                |  New todo                                        |
                |  [ <201 characters of text...>           ] [ Add ]|
                |  ! Too long: 200 characters at most (201 now).   |
```

The message sits under the field, is announced to screen readers, and the typed text stays. The Add button stays enabled. [FR7.7]

## Screen E — Editing a row (US1.4)

```
                |  [ ] [Write release notes for v2_______] [Save] [Cancel]|
                |      ! A todo needs some text.             (if empty)   |
```

Enter saves and Escape cancels. Focus returns to the row's Edit button. [FR7.8]

## Screen F — Delete confirmation (US1.5)

```
                     +--------------------------------------+
                     |  Delete this todo?                h2 |
                     |  "Review Sam's draft"                |
                     |               [ Cancel ]  [ Delete ] |
                     +--------------------------------------+
```

A modal dialog opens with focus on Cancel. Escape cancels. After Delete, focus moves to "New todo". [FR7.3][FR7.8]

## Screen G — Action failed or todo gone (US1.1 AC1.1.4, US1.3 AC1.3.4–5, US1.4 AC1.4.6, US1.5 AC1.5.5)

```
                |  ! Couldn't save. Your text is still here; try again.    |
                |  ! This todo no longer exists. The list has been reloaded.|
```

A banner appears at the top of the list, announced to screen readers. It stays until the next action. [FR7.5][FR7.6]

## Story-to-screen map

| Story | Screens |
|-------|---------|
| US1.1 Add | A, D, G |
| US1.2 See list | A, B, C |
| US1.3 Complete | A, G |
| US1.4 Edit | E, D, G |
| US1.5 Delete | F, G |
| US1.6 Keep across restarts | A (same list after restart); no screen of its own |

## Assumptions & Open Questions

- The add form is disabled while the list is loading or failed to load. This keeps people from typing into a list that isn't there. [assumption]
- Error banners stay until the next action, rather than fading, so they aren't missed. [assumption]
