# NFR Design Questions — U1 `u1-walking-skeleton`

These questions build on U1's quality requirements in `construction/u1-walking-skeleton/nfr-requirements/` and its design in `construction/u1-walking-skeleton/functional-design/functional-spec.md`. Only the choices that change how the code is shaped are asked here.

## Q1. How should the service stop a second copy from using the same data file (NFR2.4)?

A. A lock file next to the data file, created at startup and removed on exit. A second process refuses to start, and a lock left by a crashed process is detected by its process id and reclaimed.
B. Document it in the README only; no check in code
X. Other (please specify)

[Answer]: A

## Q2. Should each request get an id that appears in its log lines?

A. Yes. Give each request a short random id, put it on every log line for that request, and return it in an `X-Request-Id` header, so an error report can be matched to the log.
B. No. Method, path, status and duration are enough.
X. Other (please specify)

[Answer]: A

## Q3. How should the code be laid out?

A. One package with folders by building block: `src/storage`, `src/domain`, `src/api`, `src/web` (page), and `src/main.ts`, which wires them up. Tests sit beside the code they test.
B. One package with a `test/` folder kept apart from `src/`
C. Separate npm workspaces for the service and the page
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- Q1: A lock file `<data file>.lock` holds the process id. A second process refuses to start, and a stale lock from a dead process is reclaimed.
- Q2: Every request gets a short random id. The id is on every log line for that request and is returned as `X-Request-Id`.
- Q3: One package with `src/storage`, `src/domain`, `src/api`, `src/web` and `src/main.ts`. Tests sit beside the code they test.
- Carried in from U1's quality requirements:
  - Reads come from memory, and the change queue holds at most 100 waiting changes.
  - Saves use a temp file, flush, rename, then flush the folder.
  - The 10 KB body limit counts streamed bytes, and server timeouts are 10 s for headers and 30 s for a request.
  - Responses carry CSP and nosniff headers.
  - Logs are JSON lines.
  - On shutdown, an in-progress save gets up to 5 s to finish.

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
