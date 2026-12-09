# Intent Capture & Framing — Questions

## Sources

- [desc] Initial description: "Add a todo list API with create, list and complete endpoints"
- [scope] Workflow-selected scope: `feature`.

## Q1. [Product owner] What problem should this todo list API solve?

The request names the endpoints but not the need behind them; the answer shapes how we judge success.

A. A simple way for one person to track their own tasks
B. A practice project for trying out this way of building software
C. The back end for an app (web or mobile) that will show and manage todos
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q2. [Product owner] Who will use the API?

This decides how much we care about things like multiple users or outside callers.

A. Just me (a single user)
B. A small internal team
C. External customers, through an app that calls the API
D. Not identified
X. Other (please specify)

[Answer]: B

## Q3. [Product owner] What does success look like for this first version?

We need a measurable finish line, not "it works well".

A. Create, list and complete all work end to end, and every one is covered by passing automated tests
B. The intended users manage their todos with it every day
C. It serves as a clean reference example others can copy
D. Not yet defined
X. Other (please specify)

[Answer]: B

## Q4. [Product owner] Why build this now?

The trigger tells us how polished this needs to be.

A. Learning or trying out a new workflow
B. A real, current need for a todo tracker
C. It is one piece of a larger product being built
D. Not applicable
X. Other (please specify)

[Answer]: A

## Q5. [Product owner] What should this first version NOT do? (select all that apply)

The workflow is already set to a single feature; this is about which todo capabilities stay out for now.

A. Editing or deleting todos
B. User accounts or sign-in
C. Due dates, priorities, tags or other extra fields
D. None — nothing is explicitly excluded
X. Other (please specify)

[Answer]: B, C

## Q6. [Project sponsor] Who are the people with a stake in this work?

We only list stakeholders you name; nothing is invented.

A. Just me
B. Me plus a small team of developers
C. A wider group (other teams, managers, customers)
D. Not identified
X. Other (please specify)

[Answer]: B

## Q7. [Project sponsor] Who decides what is in scope and in what order?

A. Me alone
B. A product owner or manager
C. The team decides together
D. Not yet defined
X. Other (please specify)

[Answer]: C

## Q8. [Project sponsor] Does anyone need progress updates or reports?

A. None — no reporting needed
B. The approvals in this conversation are enough
C. Regular written status updates for others
D. Not yet defined
X. Other (please specify)

[Answer]: C

## Q9. [Product owner] Whose todos are they: one person's, or the team's?

Follow-up: you chose personal task tracking for one person (Q1), but the users are a small internal team (Q2) and sign-in is out of this version (Q5). Without sign-in, the API cannot tell people apart by account.

A. One shared list that everyone on the team sees and completes
B. Each person keeps their own list, told apart by a name they give (no sign-in)
C. It is really just one person's list; the team only helps build it
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q10. [Product owner] Which goal matters most for this first version?

Follow-up: the trigger is learning a new workflow (Q4), but success is the team using it every day (Q3).

A. Daily use by the team is the real goal; learning is a bonus
B. Learning is the goal; daily use would be nice but is not required
C. Both matter equally
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- Problem: a simple way to track tasks, used as one shared list by a small internal team (Q1, Q9)
- Users: a small internal team (Q2)
- Success: the team manages its todos with the API every day; daily use is the real goal, learning is a bonus (Q3, Q10)
- Trigger: learning a new way of building software (Q4)
- Out of this first version: user accounts or sign-in, and extra fields such as due dates, priorities or tags (Q5)
- Stakeholders: you plus a small team of developers (Q6)
- Scope and priority are decided by the team together (Q7)
- Others get regular written status updates (Q8)
- "Used every day" means at least half of the team uses the API each day (Q11)
- Status updates go to the team itself, daily (Q12, Q13)

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct

## Assumption Confirmation

- How many team members, or what share of the team, must use the API on a given day for "every day" to count as met has not been set.
- Who receives the regular written status updates is not yet known.
- How often "regular" status updates go out is not yet known.

A. Accept assumptions
B. Convert to follow-up questions

[Answer]: B. Convert to follow-up questions

## Q11. [Product owner] How many people must use the API on a given day for "used every day" to count as met?

Follow-up: success is daily use by the team (Q3, Q10), but no threshold was set.

A. Every member of the team
B. At least half of the team
C. At least one person on the team
D. Not yet defined
X. Other (please specify)

[Answer]: B

## Q12. [Project sponsor] Who receives the regular written status updates?

Follow-up: you asked for regular written status updates (Q8) but did not say for whom.

A. The team itself
B. A manager or team lead
C. People outside the team (other teams or leadership)
D. Not identified
X. Other (please specify)

[Answer]: A

## Q13. [Project sponsor] How often should status updates go out?

Follow-up: "regular" (Q8) needs an interval.

A. Daily
B. Weekly
C. At each milestone (for example when a stage is approved)
D. Not yet defined
X. Other (please specify)

[Answer]: A
