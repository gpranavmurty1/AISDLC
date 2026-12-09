# Security Requirements — U1 `u1-walking-skeleton`

Derived from NFR4 and NFR5 in `inception/requirements-analysis/requirements.md`, the checks in `construction/u1-walking-skeleton/functional-design/rules.md` (BR1.1, BR2.1–BR2.5, BR5.1, BR6.1), the startup workflow in `construction/u1-walking-skeleton/functional-design/functional-spec.md`, and contract C1 in `inception/contract-design/contract-summary.md`.

## Threat context

The service runs on one internal machine for one team. There is no sign-in, so anyone who can reach it can change any todo. This is an accepted risk (NFR4). The real threats are:
- malformed or oversized input crashing the service or corrupting the file;
- script injected through todo text running in a teammate's browser;
- path tricks reading files outside the page folder;
- accidental exposure beyond the internal network.

## Requirements

| ID | Requirement | Rule | Check |
|---|---|---|---|
| NFR4.1 | Host and port come from `HOST` and `PORT`, and the data file from `TODO_DATA_FILE`. Defaults: `127.0.0.1`, `3000`, `./data/todos.json`. | BR5.1 | Unit test of config parsing; README documents all three |
| NFR4.2 | The default host keeps a fresh checkout off the network. The startup log line says how to share it (`HOST=0.0.0.0`). Trade-off: NFR4 asks for network reach on a configurable host. Because there is no sign-in, being safe by default wins, and reaching the network takes one documented setting. | BR5.1, W1 step 6 | Unit test of the startup log fields |
| NFR4.3 | There is no authentication. This is an accepted risk, recorded here and in the README, and is not to be "fixed" silently. | — | README review |
| NFR5.1 | Request bodies over 10 KB are refused with 413 before parsing. This applies whether the size comes from Content-Length or from counting streamed (chunked) bytes. Server timeouts: headers within 10 s, the whole request within 30 s. | BR2.1 | API tests with an 11 KB body sent both ways |
| NFR5.2 | Malformed JSON, a non-object body, or missing or non-string `text` is refused with 400 BAD_REQUEST. | BR2.2 | API tests |
| NFR5.3 | The text rule is enforced by TodoDomain whatever the page does: trimmed, 1–200 code points. | BR1.1, BR2.3 | Domain unit tests and an API test bypassing the page |
| NFR5.4 | The page never inserts todo text as markup. Text with `<script>` shows literally. | BR6.1 | Page test (DOM) asserting text content |
| NFR5.5 | Static files are served only from the page folder. Traversal (`..`, encoded variants) answers 404, and `/api` never falls through to static files. | BR2.5 | API tests with traversal paths |
| NFR5.6 | Error answers never include stack traces or file paths. Causes go to the log only. | BR3.2, BR5.2 | API test for SAVE_FAILED with a forced write error |
| NFR5.7 | The service has no secrets, credentials or keys. No configuration value is secret. | — | Lint and review |
| NFR5.8 | Answers carry `Content-Type` and `X-Content-Type-Options: nosniff`. Every HTML response carries a Content-Security-Policy of `default-src 'self'`, and the page uses no inline script or style, so the policy needs no exceptions. | BR6.1 | API test on headers |

## Dependencies

- U1 has no runtime dependencies (`node:http`) [Q2]. That leaves dev dependencies (TypeScript, Vitest, ESLint, Prettier) as the only supply-chain surface. `npm audit` is run before merge, and it is advisory only.
