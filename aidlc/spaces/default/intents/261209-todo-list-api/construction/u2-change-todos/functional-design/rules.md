# Business Rules — U2 `u2-change-todos`

Sources:
- The requirements in `inception/requirements-analysis/requirements.md` (FR and NFR IDs).
- U2's stories in `inception/user-stories/stories.md`, assigned in `inception/units-generation/unit-of-work-story-map.md`.
- Contracts C1 and C2 in `inception/contract-design/contract-summary.md`.
- The answers in `functional-design-questions.md` (Q1–Q3).

U1's rules (BR1.1–BR6.6) still apply. U2's rules are numbered from BR7.1, so an ID means the same thing in both Units.

```yaml
rules:
  - id: BR7.1
    statement: Completing marks a todo done in its place; completing a done todo succeeds and changes nothing.
    category: policy
    applies_to: Todo.done
    trigger: Complete request
    logic: >
      IF no todo has this id THEN refuse with notFound. IF it is already done THEN return it
      unchanged, without saving. OTHERWISE set done to true, keep its place, text and creation
      time, save (BR3.2) and return it. No operation sets done back to false.
    violation: NOT_FOUND, 404
    source: FR3.1, FR3.2, FR3.3, FR3.4

  - id: BR7.2
    statement: Editing replaces the text of a todo that is not done, using the same text rule as adding.
    category: validation
    applies_to: Todo.text
    trigger: Edit request
    logic: >
      Check in BR2.3's order. IF no todo has this id THEN refuse with notFound. IF it is done THEN
      refuse with todoDone and the message "Completed todos can't be edited". IF the text breaks
      BR1.1 THEN refuse with textInvalid. IF the trimmed text equals the current text THEN return the
      todo unchanged, without saving. OTHERWISE replace the text, keep everything else, save (BR3.2)
      and return it.
    violation: NOT_FOUND 404, TODO_DONE 409, TEXT_INVALID 400; the text is unchanged
    source: FR4.1, FR4.2, FR4.3

  - id: BR7.3
    statement: Deleting removes a todo, done or not, for everyone.
    category: policy
    applies_to: TodoList.todos
    trigger: Delete request
    logic: >
      IF no todo has this id THEN refuse with notFound. OTHERWISE remove it, keep the order of the
      rest, and save (BR3.2). There is no undo.
    violation: NOT_FOUND, 404
    source: FR5.1, FR5.2

  - id: BR7.4
    statement: An id is an opaque string; one that matches no todo is "not found".
    category: validation
    applies_to: Complete, edit and delete requests
    trigger: Request names a todo
    logic: >
      Compare the id exactly with the stored ids. Do not check its format separately: an id that
      isn't a UUID gives notFound, not a different error.
    violation: NOT_FOUND, 404
    source: FR3.4, FR4.3, FR5.2

  - id: BR7.5
    statement: U2's changes run one at a time through U1's queue, so the later change wins.
    category: constraint
    applies_to: Complete, edit, delete
    trigger: A change is submitted
    logic: >
      Submit each change to U1's queue (BR3.1). Every check in BR7.1–BR7.3 runs when the change's
      turn comes, against the list as it is then. So two edits of one todo both succeed and the later
      text stays; an edit queued behind a delete is refused with notFound, and behind a complete with
      todoDone. U2 adds a third form to C2's ChangeResult, `{ unchanged: Outcome }`, for a success
      that changes nothing: the queue resolves with that outcome and does not save.
    violation: As BR7.1–BR7.3
    source: FR8.1, FR3.2, ADR-002

  - id: BR8.1
    statement: The service offers complete, edit and delete as contract C1 defines them.
    category: policy
    applies_to: HttpApi routes
    trigger: Request under /api/todos/{id}
    logic: >
      POST /api/todos/{id}/complete answers 200 with the todo. PATCH /api/todos/{id} answers 200 with
      the todo. DELETE /api/todos/{id} answers 204 with no body. Outcomes map to C1's codes: notFound
      to NOT_FOUND 404, todoDone to TODO_DONE 409, textInvalid to TEXT_INVALID 400, saveFailed to
      SAVE_FAILED 500. The id is one path segment, percent-decoded once; an empty segment or one that
      can't be decoded gives 404. Wrong methods give 405 with an Allow header (BR2.4).
    violation: As stated
    source: FR3.1, FR4.1, FR5.1, NFR5

  - id: BR8.2
    statement: U2's endpoints pass the same request checks as U1's, in the same order.
    category: validation
    applies_to: Complete, edit and delete requests
    trigger: Request received
    logic: >
      Check route and method, then that the request comes from the page's own site (U1's check on
      every change, 403), then the body size (BR2.1). Edit also needs BR2.2's shape. Complete and
      delete need no body: one that is sent is ignored, but over 10,240 bytes it is refused with 413.
      The 403 and the 413 are additions to C1 for these endpoints and use its existing codes.
    violation: BAD_REQUEST 403 or 400, BODY_TOO_LARGE 413
    source: NFR5

  - id: BR9.1
    statement: Only one todo can be edited at a time, and typed text is never thrown away without the person choosing to.
    category: constraint
    applies_to: Todo rows
    trigger: Edit pressed on a row
    logic: >
      The row's text becomes a field holding the current text, with Save and Cancel, and focus goes
      to the field. Until Save succeeds or the person cancels, every other row's tick box, Edit and
      Delete are disabled, and so is the edited row's tick box; the edited row shows no Edit or Delete.
      Adding a todo still works, and a todo added meanwhile gets disabled controls too. When the edit
      ends, the controls are enabled again.
    violation: n/a
    source: FR7.1, FR7.5, functional-design Q1

  - id: BR9.2
    statement: Enter or Save saves an edit; Escape or Cancel drops it; focus returns to the row's Edit button.
    category: policy
    applies_to: The open edit
    trigger: Save, Enter, Cancel or Escape
    logic: >
      Cancel and Escape restore the old text and send nothing. Save trims the text; IF it equals the
      text the edit started from THEN close the edit and send nothing. OTHERWISE send the edit, and on
      success show the text the service returned and announce "Todo updated". In every one of these
      cases focus goes to the row's Edit button. While a save is running, the field is read-only and
      Save, Cancel, Enter and Escape do nothing.
    violation: n/a
    source: FR4.1, FR7.8

  - id: BR9.3
    statement: A refused or failed edit keeps the row open with the typed text and a message under the field.
    category: validation
    applies_to: The open edit
    trigger: Text breaks BR1.1, or the save fails or times out
    logic: >
      Check BR1.1 in the page before sending; the service's answer is final. Show the message under
      the field, link it to the field, announce it, keep the text, keep Save enabled, and leave focus
      in the field. For a save failure, no answer within 10 seconds, or any refusal BR9.4 doesn't
      cover, the message is the service's own where it sent one for a refusal, otherwise "Couldn't
      save. Your text is still here; try again." The list is not reloaded after a timeout, because
      saving the same text twice does no harm.
    violation: Inline error
    source: FR4.1, FR7.5, FR7.7

  - id: BR9.4
    statement: When an edit can't be saved because the todo is gone or done, the page says so, shows the typed text, and reloads the list.
    category: policy
    applies_to: The open edit
    trigger: The service answers NOT_FOUND or TODO_DONE to an edit
    logic: >
      Close the edit, reload the list, then show the banner. For NOT_FOUND it says "This todo no longer
      exists."; for TODO_DONE, "Completed todos can't be edited." Both add `Your text was: "<typed
      text>"`, as plain text (BR6.1), so the person can copy it.
    violation: Banner
    source: FR4.2, FR4.3, FR7.6, functional-design Q2

  - id: BR9.5
    statement: A list reload keeps an open edit.
    category: constraint
    applies_to: The open edit
    trigger: The list reloads while an edit is open (an add timed out, BR6.4)
    logic: >
      IF the todo is still listed and not done THEN show its row in edit mode again with the typed
      text and any message under the field. IF it is gone or done THEN end the edit with BR9.4's
      banner, without a second reload. IF the reload fails THEN keep the edit and apply this rule when
      "Try again" succeeds.
    violation: n/a
    source: FR7.5, functional-design Q1

  - id: BR9.6
    statement: Ticking the box completes a todo; the row changes only when the service has answered.
    category: policy
    applies_to: Todo rows
    trigger: Tick box pressed on a todo that isn't done
    logic: >
      Disable the row's controls and send the complete request. On success show the done row: ticked
      disabled box, crossed-out text, "(done)", Delete, no Edit (FR7.2). Announce "Todo completed" and
      move focus to the row's Delete button, because a disabled box can't hold focus. On failure untick
      the box, show the row as before, show the banner "Couldn't mark this todo done. Try again.", and
      return focus to the box.
    violation: Banner; the row is as before
    source: FR3.1, FR3.3, FR7.2, FR7.5, NFR3

  - id: BR9.7
    statement: Delete asks first, naming the todo; Cancel or Escape changes nothing.
    category: policy
    applies_to: Delete dialog
    trigger: Delete pressed on a row
    logic: >
      Open a modal dialog titled "Delete this todo?" showing the todo's text as plain text, with focus
      on Cancel and focus kept inside it. Cancel or Escape closes it and returns focus to the row's
      Delete button. Confirming sends the delete request; until the answer comes, both buttons and
      Escape do nothing. On success close the dialog, remove the row, show the empty view if it was the
      last one, announce "Todo deleted", and move focus to "New todo".
    violation: n/a
    source: FR5.1, FR7.3, FR7.8, NFR3

  - id: BR9.8
    statement: A failed delete closes the dialog, keeps the row, and shows a banner.
    category: policy
    applies_to: Delete dialog
    trigger: The service can't save the delete, or can't be reached
    logic: >
      Close the dialog, leave the row as before, show the banner "Couldn't delete. Try again.", and
      return focus to the row's Delete button.
    violation: Banner
    source: FR7.5, functional-design Q3

  - id: BR9.9
    statement: When a complete or delete finds the todo gone, or gets no answer in time, the page reloads the list and says why.
    category: policy
    applies_to: Complete and delete on the page
    trigger: NOT_FOUND, or no answer within 10 seconds
    logic: >
      Close the dialog if it is open, reload the list, then show the banner. For NOT_FOUND it says
      "This todo no longer exists. The list has been reloaded." After a timeout the change may have
      been saved, so the reloaded list shows the truth: IF the todo is now done, or gone after a
      delete, THEN show no error and announce the success as usual. OTHERWISE show BR9.6's or BR9.8's
      failure banner. Focus goes to "New todo". IF the reload fails THEN show U1's load error view
      with its "Try again", and the banner without the words about reloading.
    violation: Banner
    source: FR3.4, FR5.2, FR7.6, Contract Design Q4

  - id: BR9.10
    statement: Answers update the page in a safe order, and repeat presses send nothing.
    category: constraint
    applies_to: All changes on the page
    trigger: A change or a reload is in progress
    logic: >
      Ignore a repeat press on a control whose request is running. Find the row by todo id when an
      answer arrives, not by position. IF a change's answer arrives while the list is loading THEN
      apply it after the list is shown, so an older list can't hide it; ignore it if the todo is no
      longer listed.
    violation: n/a
    source: FR8.1, interaction-spec.md

  - id: BR9.11
    statement: The banner sits above the list, is announced at once, and stays until the next action.
    category: policy
    applies_to: Failure banner
    trigger: BR9.4, BR9.6, BR9.8 or BR9.9 shows a message
    logic: >
      Show one banner at a time in an alert region. Clear it when the person next adds, ticks, edits,
      saves, confirms a delete, or presses "Try again". Pressing Cancel or Escape doesn't clear it.
      Announce successes in U1's polite status region.
    violation: n/a
    source: FR7.5, FR7.6, NFR3

  - id: BR9.12
    statement: Every row control names its todo and works by keyboard alone.
    category: constraint
    applies_to: Row controls and dialog
    trigger: Rendering a row or the dialog
    logic: >
      The tick box is labelled "Mark '<text>' done", the buttons "Edit '<text>'" and "Delete
      '<text>'", and the edit field "Edit '<text>'" with the old text. Tab order follows reading
      order. Labels follow the text after an edit.
    violation: n/a
    source: NFR3, FR7.2
```

## Rules Summary

| Rule | Short statement | Source |
|---|---|---|
| BR7.1 | Complete is one-way; repeating it succeeds | FR3.1–FR3.4 |
| BR7.2 | Edit only if not done; same text rule | FR4.1–FR4.3 |
| BR7.3 | Delete any todo | FR5.1, FR5.2 |
| BR7.4 | Ids are opaque; no match is "not found" | FR3.4, FR4.3, FR5.2 |
| BR7.5 | Through U1's queue; later change wins | FR8.1 |
| BR8.1 | Endpoints and answers as in C1 | FR3–FR5, NFR5 |
| BR8.2 | Same request checks as U1 | NFR5 |
| BR9.1 | One edit at a time | Q1 |
| BR9.2 | Save, cancel and focus | FR4.1, FR7.8 |
| BR9.3 | Failed edit keeps the text | FR7.5, FR7.7 |
| BR9.4 | Todo gone or done during an edit | FR7.6, Q2 |
| BR9.5 | A reload keeps an open edit | FR7.5, Q1 |
| BR9.6 | Ticking a todo | FR3.1, FR7.2, FR7.5 |
| BR9.7 | Delete dialog | FR7.3, FR7.8 |
| BR9.8 | Failed delete | FR7.5, Q3 |
| BR9.9 | Todo gone, or no answer, for complete and delete | FR7.6 |
| BR9.10 | Safe order of answers; no double submits | FR8.1 |
| BR9.11 | Banner behaviour | FR7.5, FR7.6 |
| BR9.12 | Labels and keyboard | NFR3 |
