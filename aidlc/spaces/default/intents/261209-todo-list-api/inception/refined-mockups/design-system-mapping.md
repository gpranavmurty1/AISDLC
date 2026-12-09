# Design System Mapping

There is no brand guideline or component library (rough mockups Q6, plain look). This page maps each element to plain HTML elements and a small set of tokens. That keeps it consistent without adding a library.

## Components to elements

| Component (interaction-spec.md) | HTML elements | Notes |
|---|---|---|
| Page shell | `header` with `h1`, `main` | Centred column, max-width about 640 px [Q1] |
| AddTodoForm | `form`, `label`, `input type=text`, `button` | One primary button |
| Todo list | `ul aria-label="Todos"` | |
| TodoRow | `li`, `input type=checkbox`, `span`, two `button`s | Text buttons "Edit" and "Delete" [Q2] |
| ConfirmDeleteDialog | `dialog` | Native dialog element |
| StatusRegion | `div aria-live="polite"`, visually hidden | Screen-reader only [Q3] |
| ErrorBanner | `div role="alert"` | |

## Tokens

| Token | Value | Use |
|---|---|---|
| space-1 / 2 / 3 / 4 | 4 / 8 / 16 / 24 px | Gaps and padding |
| width-column | 640 px | Page column [Q1] |
| font-body | system UI font, 16 px | All text |
| color-text | #1a1a1a | Text (contrast over 15:1 on white) |
| color-muted | #595959 | Done text and "(done)" (7:1 on white) |
| color-primary | #0b57d0 | Add and Delete-confirm buttons (white text 6:1) |
| color-error | #b3261e | Error text and banner border (6.5:1 on white) |
| focus-ring | 2 px solid #0b57d0, 2 px offset | Every focusable element |
| target-min | 44 × 44 px | Buttons and tick boxes (WCAG 2.1) |

## Assumptions & Open Questions

- The colour values are proposals that meet the WCAG AA contrast ratios listed; the team can change them freely within those ratios. [assumption]
