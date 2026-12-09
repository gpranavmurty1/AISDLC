# Entities — U1 `u1-walking-skeleton`

Sources:
- The Todo entity owned by TodoDomain in `inception/domain-design/components.md`.
- Contract C1's `Todo` schema in `inception/contract-design/contract-summary.md`.
- The answers in `functional-design-questions.md` (Q1, Q2).

```yaml
entities:
  - name: Todo
    description: One item on the team's shared list.
    owner: TodoDomain
    attributes:
      - name: id
        type: identifier
        required: true
        unique: true
        constraints: Random UUID (version 4) assigned by the service at creation; never changes [Q1]
      - name: text
        type: string
        required: true
        min: 1
        max: 200
        constraints: >
          Leading and trailing whitespace removed (spaces, tabs, line breaks). Length counted in
          Unicode code points [Q2]. Stored and returned exactly as accepted; always shown as plain text.
      - name: done
        type: boolean
        required: true
        default: false
        constraints: Once true, never returns to false (FR3.3; set by U2)
      - name: createdAt
        type: timestamp
        required: true
        constraints: Set at creation in UTC; informational only, list order is stored order
    entity_constraints:
      - No two todos share an id.
    relationships: []

  - name: TodoList
    description: The whole shared list, the unit that is loaded and saved.
    owner: TodoDomain (held in memory), persisted by TodoStorage
    attributes:
      - name: version
        type: integer
        required: true
        allowed_values: [1]
        constraints: Data file format version
      - name: todos
        type: list of Todo
        required: true
        constraints: Order is creation order; new todos are appended
    entity_constraints:
      - Every element is a valid Todo; ids are unique within the list.
    relationships:
      - target: Todo
        cardinality: one TodoList contains zero or more Todos
        direction: TodoList -> Todo
```

## Summary

There is one business entity, the **Todo**. The **TodoList** is its container: the shape held in memory and written to the data file as `{ "version": 1, "todos": [...] }`. Ids are UUIDs, and text is 1–200 Unicode characters after trimming. The `done` flag starts false; U2 is the Unit that sets it. Order is the order todos were added.
