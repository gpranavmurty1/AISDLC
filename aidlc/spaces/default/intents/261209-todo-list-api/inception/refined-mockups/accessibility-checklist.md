# Accessibility Checklist — WCAG 2.1 AA basics

The target is keyboard-only use with screen-reader labels (rough mockups Q5; requirements NFR3). Each item is a pass/fail check for Build and Test, linked to the screens in `mockups.md` and the components in `interaction-spec.md`.

| # | Check | Where | Source |
|---|---|---|---|
| A1 | Page declares `lang="en"`; one `h1` "Team Todos"; the dialog title is `h2` | Shell, F | WCAG 3.1.1, 1.3.1 |
| A2 | Landmarks: `header` and `main` | Shell | WCAG 1.3.1 |
| A3 | Every action (add, complete, edit, save, cancel, delete, confirm, try again) works by keyboard alone, in visual order | A–G | NFR3, WCAG 2.1.1, 2.4.3 |
| A4 | Visible focus ring on every focusable element (2 px, at least 3:1 contrast) | All | WCAG 2.4.7 |
| A5 | "New todo" field has a visible label; errors are linked to the field | A, D | WCAG 3.3.2, 3.3.1 |
| A6 | Each tick box and button names its todo ("Delete 'Book room'") | A | WCAG 2.4.6, 4.1.2 |
| A7 | Done state is read as "done" and shown in words, not by strike-through or colour alone | A | FR7.2, WCAG 1.4.1 |
| A8 | Success status and errors are announced (polite live region; alert banner) | D, G | FR7.7, WCAG 4.1.3 |
| A9 | Delete dialog traps focus, closes on Escape, and returns focus as specified | F | FR7.3, FR7.8 |
| A10 | Text contrast is at least 4.5:1, and UI components at least 3:1 | Tokens | WCAG 1.4.3, 1.4.11 |
| A11 | Buttons and tick boxes are at least 44 × 44 px | Tokens | WCAG 2.5.5 (target) |
| A12 | Layout works at 200% browser zoom with no lost content | All | WCAG 1.4.4 |
| A13 | Todo text containing markup is shown as plain text | A | FR7.9 |
| A14 | Loading, empty and error views each say what happened in words | B, C | FR7.4 |

## How to check

- Keyboard: unplug the mouse and run each user story's acceptance criteria.
- Screen reader: VoiceOver on macOS for A6–A9.
- Automated: an axe scan of screens A–G (catches about 30% of issues, so it does not replace the manual checks).
