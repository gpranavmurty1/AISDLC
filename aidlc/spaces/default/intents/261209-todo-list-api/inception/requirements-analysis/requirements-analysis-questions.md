# Requirements Analysis — Questions

Initial description: "Add a todo list API with create, list and complete endpoints" [desc]
Inputs: intent statement, scope document, rough mockups and team practices. Two items were handed here to settle: how daily use is counted, and the mockup edge cases (R-01 to R-05). Corners I can settle with a sensible default (empty text, failed saves keeping typed text, focus after actions, safe file writes) are written as requirements you can correct at the gate rather than asked here.

## Q1. [Product owner] How is "at least half the team uses it daily" counted?

No sign-in is in scope, and extra fields are out.

A. Each todo carries an optional "added by" name (the one allowed extra field); daily use = distinct names that add or complete a todo that day
B. No name field; the service counts activity per day (todos added, completed, edited, deleted) and the team judges use in its daily update
C. No measurement in the product; team members say in the daily update whether they used it
X. Other (please specify)

[Answer]: C

## Q2. [Product owner] What happens to a completed todo's tick box and text?

Reopening is out of scope (mockup finding R-01, R-04).

A. The tick box is shown ticked and disabled ("done"); the text can no longer be edited, but the todo can still be deleted
B. The tick box is shown ticked and disabled; the text can still be edited and deleted
C. Replace the tick box with a plain "Done" label; editing is not allowed, deleting is
X. Other (please specify)

[Answer]: A

## Q3. [Product owner] How long can a todo's text be?

A. Up to 200 characters
B. Up to 500 characters
C. Up to 1,000 characters
X. Other (please specify)

[Answer]: A

## Q4. [Product owner] If two people change the same todo around the same time, what should happen?

The page refreshes only when reloaded (mockup assumption).

A. The last change wins; that is fine for a small team
B. The second change is refused with "this todo changed, reload to see the latest"
C. Not yet decided
X. Other (please specify)

[Answer]: A

## Q5. [Security] Who can reach the service, given there is no sign-in?

A. Only the machine it runs on (localhost)
B. Anyone on the team's internal network
C. Not yet decided
X. Other (please specify)

[Answer]: B

## Q6. [Product owner] Roughly how many todos will the shared list hold at most?

This sets the speed target and whether the list needs paging.

A. Up to about 200; the whole list shows on one page and loads within 1 second
B. Up to about 1,000; one page, loads within 2 seconds
C. More than 1,000; the list needs paging
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- Daily use is not measured in the product; team members report it in the daily update, so no name field is added (Q1)
- A completed todo shows a ticked, disabled box marked "done"; its text can't be edited, but it can still be deleted (Q2)
- Todo text is 1 to 200 characters (Q3)
- If two people change the same todo, the last change wins (Q4)
- Anyone on the team's internal network can reach the service; there is no sign-in, so anyone who can reach it can change any todo (Q5)
- Up to about 200 todos; the whole list shows on one page and loads within 1 second (Q6)
- No contradictions found. Note: Q1 drops the in-product counting the scope backlog had as B8 "Should"; Q5 means the open-access risk is accepted.

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
