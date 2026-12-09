# Initiative Brief — Team Todo List

One-page summary of the Ideation phase for approval before planning and design.

## Intent and Problem

A small internal team needs one shared todo list it uses every day. People can create, list and complete todos, plus edit and delete them. There is no sign-in and there are no extra fields such as due dates. Daily use is the real goal; learning a new workflow is a bonus. Source: `ideation/intent-capture/intent-statement.md`.

**Success measure:** at least half the team manages todos through the list each day. How that is counted is still open (see Risks).

## Stakeholders

The requester and a small developer team who decide together. Progress goes to the team itself as a daily written update. Source: `ideation/intent-capture/stakeholder-map.md`. The team has agreed to this intent and scope. [Q1]

## Market Validation and Feasibility

Not run. This is an internal tool with no market positioning, no outside integrations and no regulation, so market research and feasibility were skipped as not applicable.

## Scope Boundary

| In this version | Out of this version |
|-----------------|---------------------|
| Create, list, complete, edit and delete todos on one shared list | Sign-in or user accounts |
| A simple web page for all five actions | Due dates, priorities, tags |
| Todos kept when the service restarts | Filtering, reopening, created/completed times |

Delivery order: create and list first, then complete, then the rest. Target is one week; if it does not fit, the date slips rather than scope being cut. Source: `ideation/scope-definition/scope-document.md`, `intent-backlog.md`.

## Concept Visuals

One desktop page with an add box at the top and the shared list below. Each row has a tick box, Edit and Delete. Completed todos stay in place, crossed out. Delete asks first, and the page works by keyboard alone with screen-reader labels. Source: `ideation/rough-mockups/wireframes.md`.

## Team Plan

The requester plus a small internal team. Team formation was skipped because the team is small.

## Risks

| Risk | Handling |
|------|----------|
| How daily use is counted is undecided (names on todos vs. no extra fields) | Settle in Requirements Analysis [Q2] |
| Mockup edge cases: checkbox on completed rows, failed-save paths, empty text, focus and long text | Accepted at mockup approval; settle in Requirements Analysis [Q2] |
| Scope grew beyond the original three actions against a one-week target | The person chose to let the date slip rather than cut scope |

## Recommendation

**Go** into planning and design. [Q3]

## Assumptions & Open Questions

None.
