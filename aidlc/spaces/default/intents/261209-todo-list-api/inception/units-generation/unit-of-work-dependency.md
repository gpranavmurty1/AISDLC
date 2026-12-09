# Unit Dependencies

The topology only. Which Unit is built first, and why, is decided in Delivery Planning.

## Edges

```yaml
units:
  - name: u1-walking-skeleton
    kind: service
    depends_on: []
  - name: u2-change-todos
    kind: service
    depends_on: [u1-walking-skeleton]
```

- **U2 depends on U1.** U2 adds endpoints, rules and row controls to the HTTP API, Todo domain, page, and the change queue and safe save that U1 builds. U2's code and tests can't build or pass without U1's code.
- **U1 depends on nothing.** It runs end to end on its own.

```mermaid
graph LR
  U2["U2 u2-change-todos"] -->|"depends on"| U1["U1 u1-walking-skeleton"]
```

Text fallback: U2 depends on U1. U1 has no dependencies.

## Integration points

| From | To | What crosses |
|---|---|---|
| U2 | U1 | U2 adds routes to U1's HTTP API and operations to U1's Todo domain, running through U1's change queue |
| U2 | U1 | U2 extends U1's page: the todo list rows and the banner area |
| U2 | U1 | U2 uses U1's Todo entity and its storage, unchanged |

## Parallel development

None. There is only one valid order, U1 then U2, because U2 needs U1's code.

## Walking skeleton

U1 comes first in the DAG and is the integrated slice. It runs on its own as one process: the page adds a todo, the service saves it to the JSON file, and the todo still shows after a restart. U2 is not needed for that check.
