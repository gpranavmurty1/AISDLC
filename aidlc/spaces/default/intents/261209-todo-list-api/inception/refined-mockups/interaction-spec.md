# Interaction Specification — Team Todo List

Component specifications for the screens in `mockups.md`, using the component-spec template. Sources: the user stories (`inception/user-stories/stories.md`), the requirements (`inception/requirements-analysis/requirements.md`), and the rough flows (`ideation/rough-mockups/user-flow.md`).

## AddTodoForm

| Field | Value |
|---|---|
| Component | AddTodoForm |
| Description | Field and button to add a todo to the shared list |
| Category | input |

### States

| State | Description | Trigger |
|---|---|---|
| default | Empty field with the "New todo" label; Add enabled | page load after the list loads |
| focus | Visible focus ring on the field | page load, after Add, after Delete |
| disabled | Field and button disabled | list loading or load error |
| loading | Add pressed; button shows "Adding…" and repeated presses are ignored | request in flight |
| error | Inline message under the field; typed text kept | empty, over 200 characters, or save failed |

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| maxLength | number | yes | 200 | Characters allowed after trimming |
| onAdd | function | yes | — | Sends the text to the service |

### Responsive Behaviour

| Breakpoint | Behaviour |
|---|---|
| mobile (<768px) | Not supported (desktop only) |
| tablet (768–1024px) | Not supported |
| desktop (>1024px) | Centred column of about 640 px |

### Accessibility

| Requirement | Implementation |
|---|---|
| ARIA role | native `form`, `input`, `button` |
| Keyboard interaction | Tab to the field; Enter submits; Tab to Add, then Enter or Space |
| Label / aria-label | visible `<label>` "New todo"; error tied with `aria-describedby` |
| Contrast ratio | WCAG AA (4.5:1 text, 3:1 UI components) |
| Screen reader | Errors announced through the polite live region; success announces "Todo added" |
| Focus management | After a successful add, focus stays in the cleared field |

## TodoRow

| Field | Value |
|---|---|
| Component | TodoRow |
| Description | One todo: tick box, text, and Edit and Delete buttons |
| Category | display |

### States

| State | Description | Trigger |
|---|---|---|
| default | Not done: enabled tick box, text, Edit, Delete | loaded |
| hover | Buttons show a hover background | mouseover |
| focus | Focus ring on the focused control | Tab |
| done | Ticked, disabled box; text crossed out with "(done)"; no Edit | completed |
| loading | Controls disabled during a request | complete, save or delete in flight |
| editing | Text replaced by a field with Save and Cancel | Edit pressed |
| error | Row restored to its previous state; banner shown | request failed |

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| todo | object { id, text, done } | yes | — | The todo shown |
| onComplete | function | yes | — | Marks it done |
| onSave | function | yes | — | Saves edited text |
| onDelete | function | yes | — | Opens the confirm dialog |

### Responsive Behaviour

| Breakpoint | Behaviour |
|---|---|
| desktop (>1024px) | Text wraps; buttons right-aligned on the last line |

### Accessibility

| Requirement | Implementation |
|---|---|
| ARIA role | list item (`li`) in a `ul` labelled "Todos" |
| Keyboard interaction | Tab through the tick box, Edit and Delete; Space ticks; in edit mode Enter saves and Escape cancels |
| Label / aria-label | Tick box labelled "Mark '<text>' done"; buttons "Edit '<text>'" and "Delete '<text>'" |
| Contrast ratio | WCAG AA; done state shown by the word "(done)", not by strike-through or colour alone |
| Screen reader | Done rows read "<text>, done"; status "Todo completed", "Todo updated" |
| Focus management | After Save or Cancel, focus goes to this row's Edit button |

## ConfirmDeleteDialog

| Field | Value |
|---|---|
| Component | ConfirmDeleteDialog |
| Description | Asks before a todo is deleted |
| Category | feedback |

### States

| State | Description | Trigger |
|---|---|---|
| default | Title, todo text, Cancel and Delete | Delete pressed on a row |
| focus | Cancel focused first | open |
| loading | Delete disabled while the request runs | Delete confirmed |

### Accessibility

| Requirement | Implementation |
|---|---|
| ARIA role | `dialog` with `aria-modal="true"`, labelled by its h2 |
| Keyboard interaction | Focus trapped inside; Escape cancels; Enter on the focused button |
| Focus management | Cancel returns focus to the row's Delete button; Delete moves focus to "New todo" |

## StatusRegion and ErrorBanner

| Field | Value |
|---|---|
| Component | StatusRegion / ErrorBanner |
| Description | Announces success to screen readers; shows failures visibly |
| Category | feedback |

- StatusRegion is a visually hidden `aria-live="polite"` region. It announces "Todo added", "Todo completed", "Todo updated" and "Todo deleted". [Q3]
- ErrorBanner is a visible `role="alert"` banner above the list, used for "Couldn't save…" and "This todo no longer exists. The list has been reloaded." It stays until the next action. [FR7.5][FR7.6]

## Interaction rules across the page

- Double submits are ignored while a request is in flight. [corner: double submit]
- Every request's outcome updates the list from the service's answer, not from a guess. [FR8.1]
- If the service says a todo is gone, the page reloads the whole list. [FR7.6]
- Todo text is always inserted as text, never as markup. [FR7.9]
