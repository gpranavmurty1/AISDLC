# User Stories — Plan and Questions

## Plan

- **Personas:** drawn from the intent: team members using the shared list every day.
- **Format:** "As a [persona], I want [goal], so that [benefit]", INVEST, with Given/When/Then acceptance criteria (IDs `USx.y`, `ACx.y.z`).
- **Priority:** MoSCoW from requirements; the MVP line is set later in Delivery Planning.
- **Traceability:** every FR and NFR from `requirements.md` maps to a story or is deferred to a named later stage.

## Q1. [Product owner] Who should the stories be written for?

A. One persona: a team member using the web page
B. Two personas: a team member using the web page, and a team member who calls the API directly from scripts or tools
C. Two personas: a team member, and the person who runs and looks after the service
X. Other (please specify)

[Answer]: A

## Q2. [Product owner] How should the stories be grouped?

A. By action: add, see the list, complete, edit, delete, plus keeping todos across restarts; each story covers the page and the API together
B. By layer: API stories first, then web page stories
C. By workflow: a "daily use" journey broken into steps
X. Other (please specify)

[Answer]: A

## Q3. [Product owner] Where do the edge cases go (refusals, failed saves, someone else's change)?

A. As extra acceptance criteria inside each action's story
B. As separate small stories, one per edge case
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- One persona: a team member using the web page (Q1)
- Six stories grouped by action: add, see the list, complete, edit, delete, and keep todos across restarts; each covers the page and the API together (Q2)
- Edge cases (refusals, failed saves, someone else's change, focus) are extra acceptance criteria inside each story (Q3)
- Quality requirements (speed, accessibility, network access, logging, coverage, browsers) are carried as criteria where they belong or deferred to the later quality-requirements stage

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
