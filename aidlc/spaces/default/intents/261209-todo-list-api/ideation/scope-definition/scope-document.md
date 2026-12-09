# Scope Document — Todo List API

Builds on the approved intent statement (`ideation/intent-capture/intent-statement.md`): one shared todo list for a small internal team, judged by daily use, with no sign-in and no extra fields.

## In Scope (this version)

| Capability | Why it is in | Source |
|------------|--------------|--------|
| Create a todo | Named in the original request | intent-statement; Q6 |
| List all todos on the shared list | Named in the original request | intent-statement; Q6 |
| Mark a todo as complete | Named in the original request | intent-statement; Q6 |
| Edit a todo's text | Must-have for daily use | Q1 |
| Delete a todo | Must-have for daily use | Q1 |
| A simple web page the team uses to do all of the above | Daily use needs a way for people, not just tools, to reach the list | Q2 |
| Todos are kept when the service restarts | A list that empties on restart breaks daily use | Q5 |

## Out of Scope (this version)

| Capability | Source |
|------------|--------|
| User accounts or sign-in | intent-statement (Q5 there) |
| Due dates, priorities, tags and similar extra fields | intent-statement (Q5 there) |
| Filtering the list by done / not done | Q4 |
| Reopening a completed todo | Q4 |
| Showing when a todo was created or completed | Q4 |

## Timeline

- Target: within one week. [Q7]
- If everything does not fit, the deadline slips; scope is not cut. [Q9]

## Value Stream

```
[Team member opens web page] --> [Sees shared list] --> [Adds / edits / deletes a todo] --> [Marks todo done] --> [Team sees progress]
```

<!-- Text fallback: a team member opens the web page, sees the shared list, adds, edits or deletes todos, marks them done, and the whole team sees the progress. -->

## Assumptions & Open Questions

- How daily use ("at least half the team each day", from the intent) is counted is not decided. Names on todos were proposed (Q3), but whether a name may be stored on a todo, given extra fields are out, is open (Q8). To settle in Requirements Analysis. [assumption]
- "Simple web page" means a basic page for the same five actions, not a designed product. [assumption]
