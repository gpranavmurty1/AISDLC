# Logical Components — U1 `u1-walking-skeleton`

This file maps the building blocks from `inception/domain-design/components.md` onto the code layout chosen in Q3. It shows where each NFR pattern in this folder applies, following `construction/u1-walking-skeleton/functional-design/functional-spec.md` and contract C2 in `inception/contract-design/contract-summary.md`.

| Component | Folder | NFR patterns applied | Failure domain |
|---|---|---|---|
| Entry point | `src/main.ts` | Config parsing (NFR4.1), lock file (NFR2.4), listen errors (NFR6.7), signal handling (NFR6.6), startup log (NFR7.1) | Process |
| TodoStorage | `src/storage/` | Load and validate (NFR6.4), atomic save (NFR6.1, NFR6.2), file modes (NFR5.7) | Data file and its folder |
| TodoDomain | `src/domain/` | In-memory list (NFR1.1), change queue with limit (NFR2.3, NFR6.3), text rule (NFR5.3) | In-process; a failed save affects one change only |
| HttpApi | `src/api/` | Timeouts, body reader, router, static handler, headers (NFR5.1–NFR5.8), request id and request log (NFR7.2) | One request |
| WebUi | `src/web/` (built to `dist/web/`) | `textContent` rendering, no inline code (NFR5.4), single list load (NFR1.3), accessibility (NFR3.1) | One browser tab |
| Logger | `src/log.ts` | JSON lines, allow-listed fields (NFR7.1–NFR7.5) | — |

## Dependency direction

```mermaid
flowchart LR
  main[src/main.ts] --> api[src/api]
  main --> storage[src/storage]
  main --> domain[src/domain]
  api --> domain
  domain --> storage
  web[src/web] -. HTTP .-> api
```

Text fallback: `main` wires `api`, `domain` and `storage` together. `api` calls `domain`, and `domain` calls `storage`. `web` talks to `api` only over HTTP.

## Cross-cutting design for inherited requirements

- **NFR3.1 (accessibility):** WebUi uses native `form`, `label`, `input` and `button` elements, so keyboard use needs no extra code. It has one polite `role="status"` region for "Todo added" and one `role="alert"` region for errors, and the field is linked to its error with `aria-describedby`. Done rows show the word "(done)" as text. DOM tests in `src/web/*.test.ts`, using happy-dom, assert the labels, the region text and the "(done)" word.
- **NFR8.1 (coverage and merge gate):** `vitest.config.ts` sets `coverage.thresholds.lines = 80` with the v8 provider. `npm run verify` runs, in order: `tsc --noEmit`, `eslint .`, `vitest run --coverage`, the build, and the restart check. Any failure fails verify.
- **NFR9.1 (browsers):** The page's `tsconfig` targets `ES2022` with `module: ES2022`. It uses only `fetch`, `AbortSignal.timeout` and standard DOM APIs, has no bundler and no polyfills, and is loaded with `<script type="module">`.

## Blast radius

- A storage failure surfaces as SAVE_FAILED for one change. Reads keep working from memory.
- A malformed request is stopped in HttpApi and never reaches the domain.
- Shared resources: the data file, its lock and the folder holding them. There are no other shared resources.
