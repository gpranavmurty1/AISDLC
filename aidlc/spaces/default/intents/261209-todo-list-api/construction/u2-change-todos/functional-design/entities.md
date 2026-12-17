# Entities — U2 `u2-change-todos`

Sources:
- The Todo entity owned by TodoDomain in `inception/domain-design/components.md`.
- U2's scope in `inception/units-generation/unit-of-work.md`.
- Contracts C1 and C2 in `inception/contract-design/contract-summary.md`.

U2 adds no stored entity and changes no attribute. The Todo and TodoList are the ones U1 built, and the data file format stays at version 1. U2 adds the changes a Todo can go through, and one page-only item that is never stored.

```yaml
entities:
  - name: Todo
    description: One item on the team's shared list. Built in U1; U2 changes existing ones.
    owner: TodoDomain
    attributes:
      - name: id
        type: identifier
        required: true
        unique: true
        constraints: Never changes. Callers' ids are compared as plain strings (BR7.4)
      - name: text
        type: string
        required: true
        min: 1
        max: 200
        constraints: Replaced by an edit while done is false (BR7.2); same text rule as U1 (BR1.1)
      - name: done
        type: boolean
        required: true
        default: false
        constraints: Set to true by completing (BR7.1); never returns to false
      - name: createdAt
        type: timestamp
        required: true
        constraints: Never changes
    entity_constraints:
      - Completing or editing a todo keeps its place in the list.
    relationships: []

  - name: OpenEdit
    description: The edit a person has open on the page. Held by the page only; never sent or stored as such.
    owner: WebUi
    attributes:
      - name: todoId
        type: identifier
        required: true
        references: Todo.id
      - name: originalText
        type: string
        required: true
        constraints: The todo's text when Edit was pressed
      - name: typedText
        type: string
        required: true
        constraints: What is in the field now; may break the text rule until Save is pressed
    entity_constraints:
      - A page has at most one OpenEdit (BR9.1).
    relationships:
      - target: Todo
        cardinality: zero or one OpenEdit refers to one Todo
        direction: OpenEdit -> Todo
```

## Summary

The **Todo** keeps U1's shape. U2 lets its text change while it is not done, lets `done` go from false to true once, and lets it be removed. The **OpenEdit** exists only on the page. It is written down here because the page must not lose the typed text when the list reloads (BR9.5).
