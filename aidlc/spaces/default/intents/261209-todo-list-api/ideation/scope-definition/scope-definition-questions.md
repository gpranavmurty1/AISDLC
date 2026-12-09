# Scope Definition & Prioritization — Questions

Input: the approved intent statement (`ideation/intent-capture/intent-statement.md`): a shared todo list for a small internal team with create, list and complete; no sign-in and no extra fields; success means at least half the team uses it each day.

## Q1. [Product owner] Are editing and deleting todos part of this first version?

The intent names create, list and complete, and leaves editing and deleting neither in nor out. Later stages need a clear answer.

A. Both editing and deleting are must-haves for this version
B. Deleting only; editing waits
C. Both wait for a later version
D. Not yet decided
X. Other (please specify)

[Answer]: A

## Q2. [Product owner] How will people on the team actually use the API day to day?

The intent's success depends on daily use, but no app for people is in scope yet.

A. Directly, with general tools such as curl, Postman or small scripts
B. A small command-line tool is part of this version
C. A simple web page is part of this version
D. Not yet decided
X. Other (please specify)

[Answer]: C

## Q3. [Product owner] How will "at least half the team uses it each day" be counted, given there is no sign-in?

The success target needs a way to tell people apart or a stand-in measure.

A. People type their name when they create or complete a todo
B. Count the number of requests per day as a stand-in
C. Team members report their own use in the daily status update
D. Not yet decided
X. Other (please specify)

[Answer]: A

## Q4. [Product owner] Which small extras, if any, belong in this version? (select all that apply)

These stay within create, list and complete; extra fields like due dates are already out.

A. Filter the list by done / not done
B. Reopen a completed todo
C. Show when a todo was created and when it was completed
D. None of these
X. Other (please specify)

[Answer]: D

## Q5. [Product owner] Should the shared list still be there after the service restarts?

If the list vanishes on every restart, daily use by the team becomes hard.

A. Yes, todos must survive a restart
B. No, losing todos on restart is fine for this version
C. Not yet decided
X. Other (please specify)

[Answer]: A

## Q6. [Delivery lead] In what order should the capabilities be delivered?

A. Create and list first, then complete
B. All three together as one working slice
C. Riskiest part first, whichever that is
D. No preference
X. Other (please specify)

[Answer]: A

## Q7. [Delivery lead] Is there a hard deadline for this version?

A. Within a week
B. Within a month
C. No deadline
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q8. [Product owner] Is a person's name on a todo allowed, given extra fields are out?

Follow-up: you chose to count daily use by people typing their name on a todo (Q3), but the approved intent puts extra fields out of this version.

A. Yes, a name is the one allowed extra; due dates, priorities and tags stay out
B. No, count daily use another way (self-reported in the daily status update)
C. Not yet decided
X. Other (please specify)

[Answer]: C

## Q9. [Delivery lead] What gives if editing, deleting and a web page do not fit in one week?

Follow-up: the version now includes editing and deleting (Q1) and a simple web page (Q2) on top of create, list and complete, with a one-week deadline (Q7).

A. Keep everything; the deadline can slip a little
B. Keep the deadline; the web page waits for a later version
C. Keep the deadline; editing and deleting wait
D. Keep everything and the deadline; it should fit
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- In this version: create, list, complete, edit and delete todos on one shared team list (Q1)
- The team uses it through a simple web page that is part of this version (Q2)
- Todos must survive a restart of the service (Q5)
- No extras: no filtering, no reopening, no created/completed times (Q4)
- How daily use is counted is still open: names on todos were proposed, but whether a name is allowed as an extra field is not yet decided (Q3, Q8)
- Delivery order: create and list first, then complete (Q6)
- Target is one week; if it doesn't fit, the deadline slips rather than dropping scope (Q7, Q9)

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
