# User Stories — Team Todo List

Persona: P1 Team Member (`personas.md`). Stories are grouped by action, and each covers the web page and the service together (plan Q2). Edge cases are acceptance criteria inside each story (plan Q3). Requirement IDs come from `inception/requirements-analysis/requirements.md`.

## US1.1 — Add a todo

As a team member, I want to add a todo to the shared list, so that the whole team can see what needs doing.

**Priority:** Must Have · **Depends on:** none · **Requirements:** FR1.1, FR1.2, FR1.3, FR7.1, FR7.5, FR7.7, FR7.8, FR7.9, NFR5

- **AC1.1.1** Given the list has 2 todos, When I type "Book room" and press Enter or Add, Then "Book room" appears last on the list, not done, and the field clears and keeps focus.
- **AC1.1.2** Given I type only spaces, When I press Add, Then a message next to the field says a todo needs some text, it is announced to screen readers, the Add button stays enabled, and nothing is added.
- **AC1.1.3** Given I type 201 characters, When I press Add, Then a message says the text is too long (200 characters at most), my text stays in the field, and nothing is added.
- **AC1.1.4** Given the service cannot save, When I press Add, Then the page shows an error and keeps what I typed.
- **AC1.1.5** Given I type `<b>hi</b>`, When it is added, Then the list shows the characters as typed and nothing is run as markup.
- **AC1.1.6** Given a request reaches the service directly with no text or a body over 10 KB, When it is handled, Then it is refused, whatever the page does.

**INVEST:** independent (works on an empty list), small, and testable through the page and the service.

## US1.2 — See the shared list

As a team member, I want to see every todo on the shared list, so that I know what the team has on and what is done.

**Priority:** Must Have · **Depends on:** none (an empty list is valid) · **Requirements:** FR2.1, FR2.2, FR7.4, FR8.2, NFR1, NFR2, NFR9

- **AC1.2.1** Given todos A, B and C were added in that order, When I open the page, Then I see A, B, C in that order, each with its done state.
- **AC1.2.2** Given there are no todos, When I open the page, Then I see "No todos yet. Add the first one above." and the "New todo" field has focus.
- **AC1.2.3** Given the service cannot be reached, When I open the page, Then I see an error saying the list couldn't be reached and a "Try again" button, which is different from the empty view.
- **AC1.2.4** Given 200 todos, When I open the page on the internal network, Then the whole list shows within 1 second, with no paging.
- **AC1.2.5** Given another team member added a todo after I opened the page, When I reload, Then I see their todo.

**INVEST:** independent, valuable on its own, and testable with seeded data.

## US1.3 — Complete a todo

As a team member, I want to tick off a todo when it's done, so that the team sees progress without the item disappearing.

**Priority:** Must Have · **Depends on:** a todo exists (seeded in tests) · **Requirements:** FR3.1, FR3.2, FR3.3, FR3.4, FR7.2, FR7.5, FR7.6, NFR3

- **AC1.3.1** Given todo A is not done, When I tick its box, Then A stays in place, its text is crossed out, its box is ticked and disabled, and a screen reader hears "done".
- **AC1.3.2** Given A is done, When a second complete request for A arrives, Then it succeeds and A is still done.
- **AC1.3.3** Given A is done, When I look at its row, Then there is no way to mark it not done.
- **AC1.3.4** Given someone else deleted A after I loaded the page, When I tick A, Then the page says "This todo no longer exists" and reloads the list.
- **AC1.3.5** Given the service cannot save, When I tick A, Then the row returns to not done and an error is shown.

**INVEST:** independent of edit and delete, small, and testable.

## US1.4 — Edit a todo's text

As a team member, I want to fix the wording of a todo, so that the list stays accurate.

**Priority:** Must Have · **Depends on:** a not-done todo exists · **Requirements:** FR4.1, FR4.2, FR4.3, FR7.5, FR7.6, FR7.7, FR7.8, FR8.1

- **AC1.4.1** Given not-done todo A, When I press Edit, change the text and press Enter or Save, Then A shows the new text and focus returns to A's Edit button.
- **AC1.4.2** Given I am editing A, When I press Escape or Cancel, Then A keeps its old text and focus returns to A's Edit button.
- **AC1.4.3** Given I clear the text or type 201 characters, When I press Save, Then the message explains why, my text stays in the field, and A is unchanged.
- **AC1.4.4** Given A is done, When an edit request for A reaches the service, Then it is refused with "Completed todos can't be edited", and the page shows no Edit button for A.
- **AC1.4.5** Given two people change A's text close together, When both are saved, Then A shows the later text and the list is not damaged.
- **AC1.4.6** Given someone else deleted A, When I save my edit, Then the page says "This todo no longer exists", keeps my text visible in the message, and reloads the list.

**INVEST:** independent, small, and testable; the concurrency case is a service-level test.

## US1.5 — Delete a todo

As a team member, I want to remove a todo that's no longer needed, so that the list only shows real work.

**Priority:** Must Have · **Depends on:** a todo exists · **Requirements:** FR5.1, FR5.2, FR7.3, FR7.6, FR7.8, NFR3

- **AC1.5.1** Given todos A and B, When I press Delete on A, Then a dialog asks "Delete this todo?" showing A's text, with focus on Cancel.
- **AC1.5.2** Given the dialog is open, When I confirm Delete, Then A is gone for everyone and focus moves to the "New todo" field.
- **AC1.5.3** Given the dialog is open, When I press Cancel or Escape, Then nothing changes and focus returns to A's Delete button.
- **AC1.5.4** Given A is done, When I delete it, Then it is removed like any other todo.
- **AC1.5.5** Given someone else already deleted A, When I confirm Delete, Then the page says "This todo no longer exists" and reloads the list.

**INVEST:** independent, small, and testable.

## US1.6 — Keep todos across restarts

As a team member, I want the list to be there after the service restarts, so that I can trust it with my work.

**Priority:** Must Have · **Depends on:** US1.1 for a meaningful check (todos can be seeded in tests) · **Requirements:** FR6.1, FR6.2, FR6.3, FR6.4, FR6.5, NFR6, NFR7

- **AC1.6.1** Given 3 todos, one of them done, When the service is stopped and started, Then the page shows the same 3 todos and done states.
- **AC1.6.2** Given no data file exists, When the service starts for the first time, Then it starts with an empty list.
- **AC1.6.3** Given the data file contains something that isn't a todo list, When the service starts, Then it refuses to start, names the file and the problem, and leaves the file untouched.
- **AC1.6.4** Given a save is interrupted part-way, When the service starts again, Then the last good list is there.
- **AC1.6.5** Given the disk is full, When I add a todo, Then the add is refused with an error and the earlier todos are kept.
- **AC1.6.6** Given the service starts, When I look at its output, Then it shows the host, port and data file, and each request and error is logged.

**INVEST:** this is the thin first slice (add, save, see after restart) named in the team's practices; testable end to end.

## Not covered by a story

Quality requirements with no single user action are carried by the stories above where they apply. Network access (NFR4) and code quality (NFR8) are deferred to the later quality-requirements stage; see `traceability.json`.

## Dependencies

```
US1.1 --> US1.6 (restart check needs data; can be seeded)
US1.2, US1.3, US1.4, US1.5: independent; tests seed their own todos
```

<!-- Text fallback: only the restart story leans on adding todos, and its tests can seed data; the other stories are independent. -->
