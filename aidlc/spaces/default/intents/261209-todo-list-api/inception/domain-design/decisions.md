# Architecture Decisions — Domain Design

Decisions taken in Domain Design for the team todo list. Answers come from `domain-design-questions.md` (Q1–Q4). Requirement IDs refer to `inception/requirements-analysis/requirements.md`.

## ADR-001: Split the service into HttpApi, TodoDomain and TodoStorage

- **Context:** The service has a few simple rules (FR1–FR5), strict durability needs (FR6, NFR6), request safety and logging needs (NFR5, NFR7), and an 80% coverage floor (NFR8). The rules, the HTTP detail and the file handling change for different reasons and fail in different ways.
- **Decision:** Use three blocks. HttpApi handles routes, request checks, error shapes and logging. TodoDomain owns the rules and the Todo. TodoStorage handles safe JSON load and save. Calls go one way: HttpApi to TodoDomain to TodoStorage. [Q1]
- **Consequences:** Each block can be unit-tested alone; the rules are tested without a server or disk, which makes the coverage floor easy to reach. There are a few more files and interfaces than in a single module. The boundaries are internal code boundaries, so merging them later is cheap (reversible).
- **Alternatives Rejected:**
  - *Two blocks (API with rules, plus storage):* rejected because HTTP concerns would mix with the rules, and the rules couldn't be tested without HTTP.
  - *One block:* rejected because disk-failure and crash behaviour (FR6.2–FR6.5) would be hard to test in isolation.

## ADR-002: TodoDomain applies changes one at a time and saves before success

- **Context:** Several people share one list (FR8.1, last change wins). Every accepted change must be on disk before success is reported (FR6.1, NFR6). A failed save must keep the previous list (FR6.5). Node.js runs one thread, but file writes are asynchronous, so two requests could interleave their saves.
- **Decision:** TodoDomain puts changes in a queue and handles them one at a time, in arrival order. Each change is applied to a copy of the list and saved through TodoStorage. Only after the save succeeds does the copy become the current list and success return. Reads come from the in-memory list. [Q2]
- **Consequences:** Saves never clash, and the file always matches what was reported. Last change wins naturally. Throughput is limited to one save at a time, which is fine for about 200 todos and a small team (NFR1). If the service grows to many writers, this would need revisiting.
- **Alternatives Rejected:**
  - *Storage locks the file:* rejected because the domain would still need to keep its in-memory list in step with the file, and the ordering rule would be split across two blocks.
  - *No ordering (best effort):* rejected because interleaved saves could lose an accepted change, breaking NFR6.

## ADR-003: Save the whole list by writing a temporary file and renaming it

- **Context:** A crash mid-save must not leave a half-written file (FR6.2). An unreadable file must stop the service without being overwritten (FR6.4). The project rules allow no external database.
- **Decision:** TodoStorage writes the full list to a temporary file in the same folder, then renames it over the data file. On startup, a missing file means an empty list, and an invalid file stops the service with a clear message.
- **Consequences:** On normal local file systems, renaming within one folder replaces the file in one step, so readers see either the old or the new list. The whole file is rewritten on each change; at about 200 todos that's a few kilobytes.
- **Alternatives Rejected:**
  - *Write in place:* rejected because a crash could leave a corrupt file.
  - *Append-only change log:* rejected as more complex than this size needs, since it requires compaction and replay.
  - *Embedded database (for example SQLite):* rejected under the project rule to keep data in memory or a local JSON file.

## ADR-004: Plain TypeScript Web UI, served by HttpApi

- **Context:** The page is one screen with a few states (FR7). The team wants a plain look, desktop only. One address avoids cross-origin setup. The service already runs on Node.js with TypeScript.
- **Decision:** WebUi is plain TypeScript in the browser with no UI framework [Q3]. HttpApi serves its built files from the same host and port [Q4].
- **Consequences:** There are no framework dependencies to learn or update. The bundle is small, which helps the 1-second target (NFR1). The page code must handle its own state updates and focus, which interaction-spec.md already pins down. The page and the service ship together.
- **Alternatives Rejected:**
  - *React or another framework:* rejected as heavier than one screen needs.
  - *Separate static server:* rejected because it adds a second process and cross-origin rules for no benefit on one machine.
