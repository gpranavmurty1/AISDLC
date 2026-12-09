# Refined Mockups — Questions

Inputs: rough wireframes and flows (`ideation/rough-mockups/`), the six user stories (`inception/user-stories/stories.md`) and the requirements (`inception/requirements-analysis/requirements.md`). Most of the page is already settled: one desktop page; done todos ticked, disabled and crossed out; delete confirmation; keyboard and screen-reader basics; plain look. These questions cover what's still open for the detailed design.

## Q1. [Designer] How wide should the page be?

A. A centred column about 640 pixels wide, easy to scan
B. Full browser width
X. Other (please specify)

[Answer]: A

## Q2. [Designer] How should the Edit and Delete actions look on each row?

A. Text buttons labelled "Edit" and "Delete"
B. Small icons (pencil, bin) with hidden labels for screen readers
X. Other (please specify)

[Answer]: A

## Q3. [Designer] Should successful actions show a confirmation message?

A. No message; the list changing is the confirmation, and screen readers hear a short status ("Todo added")
B. A brief visible message ("Todo added") that fades after a few seconds, also read by screen readers
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- The page is a centred column about 640 pixels wide (Q1)
- Each row has text buttons labelled "Edit" and "Delete" (Q2)
- Successful actions show no visible message; the list changing is the confirmation, and screen readers hear a short status such as "Todo added" (Q3)
- Everything else follows the approved stories and requirements: done todos ticked, disabled and crossed out with no Edit; delete confirmation dialog; inline error messages that keep typed text; distinct loading, empty and error views; keyboard and screen-reader support; plain look, desktop only

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
