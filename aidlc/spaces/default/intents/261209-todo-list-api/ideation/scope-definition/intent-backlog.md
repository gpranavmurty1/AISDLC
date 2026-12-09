# Intent Backlog — Todo List API

Prioritised with MoSCoW. Each item traces to the approved intent statement (`ideation/intent-capture/intent-statement.md`) or to this stage's answers. Order follows the chosen sequence: create and list first, then complete (Q6), then the rest.

| # | Backlog item | Priority | Depends on | Source |
|---|--------------|----------|------------|--------|
| B1 | Create a todo on the shared list | Must | — | intent-statement; Q6 |
| B2 | List all todos on the shared list | Must | B1 | intent-statement; Q6 |
| B3 | Todos survive a service restart | Must | B1 | Q5 |
| B4 | Mark a todo as complete | Must | B2 | intent-statement; Q6 |
| B5 | Edit a todo's text | Must | B2 | Q1 |
| B6 | Delete a todo | Must | B2 | Q1 |
| B7 | Simple web page for create, list, complete, edit and delete | Must | B1, B2, B4, B5, B6 | Q2 |
| B8 | A way to count daily use by the team | Should | decision on Q8 | intent-statement; Q3, Q8 |

## Won't Have (this time)

- Sign-in or user accounts; due dates, priorities, tags (intent-statement)
- Filter by done, reopen, created/completed times (Q4)

## Dependencies

```
B1 --> B2 --> B4
B1 --> B3
B2 --> B5
B2 --> B6
B4, B5, B6 --> B7
```

<!-- Text fallback: create (B1) comes first; list (B2) and restart survival (B3) depend on it; complete, edit and delete (B4-B6) depend on list; the web page (B7) depends on all five actions. -->

## Assumptions & Open Questions

- B8 is "Should" rather than "Must" because the counting method is still undecided (Q8); it becomes a Must once decided, since daily use is the intent's success measure. [assumption]
