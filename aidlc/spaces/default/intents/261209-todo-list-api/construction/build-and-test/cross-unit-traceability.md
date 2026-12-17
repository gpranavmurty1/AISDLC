# Cross-Unit Traceability

**Verdict: fail.** 63 of 72 requirements and acceptance criteria are covered, and 9 are open. All 9 are built. They are open because a check by hand is missing or was only recorded here.

This comes from `aidlc engine sensor-traceability --stage build-and-test`, which reads each Unit's `traceability.json`. No criterion was handed from one Unit to another and then missed.

## Open items

| ID | Waiting for | State after this step |
|---|---|---|
| AC1.2.4, and through it FR2.1, FR2.2, FR7.1, FR7.4, FR8.2 | Opening 200 todos within 1 second on the internal network | 12.8 ms at most on one machine in Chromium; the network is still to do |
| NFR1 | NFR1.3, NFR1.4, NFR1.6: page speed on the internal network | Same |
| NFR3 | NFR3.1: keyboard pass. NFR3.2: keyboard and screen reader pass | The keyboard pass is done in Chromium, so NFR3.1 is met. The screen reader is still to do |
| NFR9 | NFR9.1: one browser. NFR9.2: all four browsers | Chromium 156 works, so NFR9.1 is met. The four browsers are still to do |

The Units' own files still mark NFR3.1 and NFR9.1 `Deferred`. They were reviewed that way, so the new results are recorded here and in `test-results.md` instead.

## Requirements

| ID | State | Covered through | Not checked yet, by the Units' files |
|---|---|---|---|
| FR1.1 | Covered | AC1.1.1, AC1.1.2, AC1.1.3, AC1.1.4, AC1.1.5, AC1.1.6 | None |
| FR1.2 | Covered | AC1.1.1, AC1.1.2, AC1.1.3, AC1.1.4, AC1.1.5, AC1.1.6 | None |
| FR1.3 | Covered | AC1.1.1, AC1.1.2, AC1.1.3, AC1.1.4, AC1.1.5, AC1.1.6 | None |
| FR2.1 | Open | AC1.2.1, AC1.2.2, AC1.2.3, AC1.2.4, AC1.2.5 | AC1.2.4 |
| FR2.2 | Open | AC1.2.1, AC1.2.2, AC1.2.3, AC1.2.4, AC1.2.5 | AC1.2.4 |
| FR3.1 | Covered | AC1.3.1, AC1.3.2, AC1.3.3, AC1.3.4, AC1.3.5 | None |
| FR3.2 | Covered | AC1.3.1, AC1.3.2, AC1.3.3, AC1.3.4, AC1.3.5 | None |
| FR3.3 | Covered | AC1.3.1, AC1.3.2, AC1.3.3, AC1.3.4, AC1.3.5 | None |
| FR3.4 | Covered | AC1.3.1, AC1.3.2, AC1.3.3, AC1.3.4, AC1.3.5 | None |
| FR4.1 | Covered | AC1.4.1, AC1.4.2, AC1.4.3, AC1.4.4, AC1.4.5, AC1.4.6 | None |
| FR4.2 | Covered | AC1.4.1, AC1.4.2, AC1.4.3, AC1.4.4, AC1.4.5, AC1.4.6 | None |
| FR4.3 | Covered | AC1.4.1, AC1.4.2, AC1.4.3, AC1.4.4, AC1.4.5, AC1.4.6 | None |
| FR5.1 | Covered | AC1.5.1, AC1.5.2, AC1.5.3, AC1.5.4, AC1.5.5 | None |
| FR5.2 | Covered | AC1.5.1, AC1.5.2, AC1.5.3, AC1.5.4, AC1.5.5 | None |
| FR6.1 | Covered | AC1.6.1, AC1.6.2, AC1.6.3, AC1.6.4, AC1.6.5, AC1.6.6 | None |
| FR6.2 | Covered | AC1.6.1, AC1.6.2, AC1.6.3, AC1.6.4, AC1.6.5, AC1.6.6 | None |
| FR6.3 | Covered | AC1.6.1, AC1.6.2, AC1.6.3, AC1.6.4, AC1.6.5, AC1.6.6 | None |
| FR6.4 | Covered | AC1.6.1, AC1.6.2, AC1.6.3, AC1.6.4, AC1.6.5, AC1.6.6 | None |
| FR6.5 | Covered | AC1.6.1, AC1.6.2, AC1.6.3, AC1.6.4, AC1.6.5, AC1.6.6 | None |
| FR7.1 | Open | AC1.1.1, AC1.1.2, AC1.1.3, AC1.1.4, AC1.1.5, AC1.1.6, AC1.2.1, AC1.2.2, AC1.2.3, AC1.2.4, AC1.2.5, AC1.3.1, AC1.3.2, AC1.3.3, AC1.3.4, AC1.3.5, AC1.4.1, AC1.4.2, AC1.4.3, AC1.4.4, AC1.4.5, AC1.4.6, AC1.5.1, AC1.5.2, AC1.5.3, AC1.5.4, AC1.5.5 | AC1.2.4 |
| FR7.2 | Covered | AC1.3.1, AC1.3.2, AC1.3.3, AC1.3.4, AC1.3.5 | None |
| FR7.3 | Covered | AC1.5.1, AC1.5.2, AC1.5.3, AC1.5.4, AC1.5.5 | None |
| FR7.4 | Open | AC1.2.1, AC1.2.2, AC1.2.3, AC1.2.4, AC1.2.5 | AC1.2.4 |
| FR7.5 | Covered | AC1.1.1, AC1.1.2, AC1.1.3, AC1.1.4, AC1.1.5, AC1.1.6, AC1.3.1, AC1.3.2, AC1.3.3, AC1.3.4, AC1.3.5, AC1.4.1, AC1.4.2, AC1.4.3, AC1.4.4, AC1.4.5, AC1.4.6 | None |
| FR7.6 | Covered | AC1.3.1, AC1.3.2, AC1.3.3, AC1.3.4, AC1.3.5, AC1.4.1, AC1.4.2, AC1.4.3, AC1.4.4, AC1.4.5, AC1.4.6, AC1.5.1, AC1.5.2, AC1.5.3, AC1.5.4, AC1.5.5 | None |
| FR7.7 | Covered | AC1.1.1, AC1.1.2, AC1.1.3, AC1.1.4, AC1.1.5, AC1.1.6, AC1.4.1, AC1.4.2, AC1.4.3, AC1.4.4, AC1.4.5, AC1.4.6 | None |
| FR7.8 | Covered | AC1.1.1, AC1.1.2, AC1.1.3, AC1.1.4, AC1.1.5, AC1.1.6, AC1.4.1, AC1.4.2, AC1.4.3, AC1.4.4, AC1.4.5, AC1.4.6, AC1.5.1, AC1.5.2, AC1.5.3, AC1.5.4, AC1.5.5 | None |
| FR7.9 | Covered | AC1.1.1, AC1.1.2, AC1.1.3, AC1.1.4, AC1.1.5, AC1.1.6 | None |
| FR8.1 | Covered | AC1.4.1, AC1.4.2, AC1.4.3, AC1.4.4, AC1.4.5, AC1.4.6 | None |
| FR8.2 | Open | AC1.2.1, AC1.2.2, AC1.2.3, AC1.2.4, AC1.2.5 | AC1.2.4 |
| NFR1 | Open | U1 NFR1.1, U1 NFR1.2, U1 NFR1.3, U1 NFR1.4, U2 NFR1.5, U2 NFR1.6 | U1 NFR1.3, U1 NFR1.4, U2 NFR1.6 |
| NFR2 | Covered | U1 NFR2.1, U1 NFR2.2, U1 NFR2.3, U1 NFR2.4, U2 NFR2.5, U2 NFR2.6 | None |
| NFR3 | Open | U1 NFR3.1, U2 NFR3.3, U2 NFR3.2 | U1 NFR3.1, U2 NFR3.2 |
| NFR4 | Covered | U1 NFR4.1, U1 NFR4.2, U1 NFR4.3, U2 NFR4.4, U2 NFR4.3 | None |
| NFR5 | Covered | U1 NFR5.1, U1 NFR5.2, U1 NFR5.3, U1 NFR5.4, U1 NFR5.5, U1 NFR5.6, U1 NFR5.7, U1 NFR5.8, U2 NFR5.9, U2 NFR5.10, U2 NFR5.11, U2 NFR5.12, U2 NFR5.13 | None |
| NFR6 | Covered | U1 NFR6.1, U1 NFR6.2, U1 NFR6.3, U1 NFR6.4, U1 NFR6.5, U1 NFR6.6, U1 NFR6.7, U2 NFR6.8, U2 NFR6.9, U2 NFR6.10, U2 NFR6.11, U2 NFR6.12 | None |
| NFR7 | Covered | U1 NFR7.1, U1 NFR7.2, U1 NFR7.3, U1 NFR7.4, U1 NFR7.5, U2 NFR7.6, U2 NFR7.7, U2 NFR7.8 | None |
| NFR8 | Covered | U1 NFR8.1, U2 NFR8.2 | None |
| NFR9 | Open | U1 NFR9.1, U2 NFR9.2 | U1 NFR9.1, U2 NFR9.2 |

## Acceptance criteria

| ID | State | Unit | File |
|---|---|---|---|
| AC1.1.1 | Covered | u1-walking-skeleton | `src/web/app.test.ts` |
| AC1.1.2 | Covered | u1-walking-skeleton | `src/web/app.test.ts` |
| AC1.1.3 | Covered | u1-walking-skeleton | `src/web/app.test.ts` |
| AC1.1.4 | Covered | u1-walking-skeleton | `src/web/app.test.ts` |
| AC1.1.5 | Covered | u1-walking-skeleton | `src/web/app.test.ts` |
| AC1.1.6 | Covered | u1-walking-skeleton | `src/api/api.test.ts` |
| AC1.2.1 | Covered | u1-walking-skeleton | `src/web/app.test.ts` |
| AC1.2.2 | Covered | u1-walking-skeleton | `src/web/app.test.ts` |
| AC1.2.3 | Covered | u1-walking-skeleton | `src/web/app.test.ts` |
| AC1.2.4 | Open | u1-walking-skeleton | `src/web/app.ts` (built; not timed on the internal network) |
| AC1.2.5 | Covered | u1-walking-skeleton | `src/api/api.test.ts` |
| AC1.3.1 | Covered | u2-change-todos | `src/web/app.test.ts` |
| AC1.3.2 | Covered | u2-change-todos | `src/domain/todoDomain.test.ts` |
| AC1.3.3 | Covered | u2-change-todos | `src/web/app.test.ts` |
| AC1.3.4 | Covered | u2-change-todos | `src/web/app.test.ts` |
| AC1.3.5 | Covered | u2-change-todos | `src/web/app.test.ts` |
| AC1.4.1 | Covered | u2-change-todos | `src/web/app.test.ts` |
| AC1.4.2 | Covered | u2-change-todos | `src/web/app.test.ts` |
| AC1.4.3 | Covered | u2-change-todos | `src/web/app.test.ts` |
| AC1.4.4 | Covered | u2-change-todos | `src/api/api.test.ts` |
| AC1.4.5 | Covered | u2-change-todos | `src/domain/todoDomain.test.ts` |
| AC1.4.6 | Covered | u2-change-todos | `src/web/app.test.ts` |
| AC1.5.1 | Covered | u2-change-todos | `src/web/app.test.ts` |
| AC1.5.2 | Covered | u2-change-todos | `src/web/app.test.ts` |
| AC1.5.3 | Covered | u2-change-todos | `src/web/app.test.ts` |
| AC1.5.4 | Covered | u2-change-todos | `src/domain/todoDomain.test.ts` |
| AC1.5.5 | Covered | u2-change-todos | `src/web/app.test.ts` |
| AC1.6.1 | Covered | u1-walking-skeleton | `src/storage/fileStore.test.ts` |
| AC1.6.2 | Covered | u1-walking-skeleton | `src/storage/fileStore.test.ts` |
| AC1.6.3 | Covered | u1-walking-skeleton | `src/storage/fileStore.test.ts` |
| AC1.6.4 | Covered | u1-walking-skeleton | `src/storage/fileStore.test.ts` |
| AC1.6.5 | Covered | u1-walking-skeleton | `src/domain/todoDomain.test.ts` |
| AC1.6.6 | Covered | u1-walking-skeleton | `src/log.test.ts` |

Tests in `src/web/app.test.ts` run in `happy-dom`, which simulates a browser.
