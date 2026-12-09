# NFR Requirements Questions — U1 `u1-walking-skeleton`

These questions settle what remains open for U1's quality requirements. They build on NFR1–NFR9 in `inception/requirements-analysis/requirements.md` and the U1 design in `construction/u1-walking-skeleton/functional-design/`. Everything else is already fixed: TypeScript, Node.js, Vitest, a local JSON file, and 80% coverage.

## Q1. Which Node.js version should the service target?

A. Node.js 22 LTS (current long-term support release)
B. Node.js 20 LTS (older, still supported)
C. Whatever is installed; no minimum version
X. Other (please specify)

[Answer]: A

## Q2. How should the service handle HTTP?

A. Node's built-in `node:http` module, with no web framework. This adds no runtime dependencies, and the design already covers routing, the 10 KB limit and static files.
B. A small framework such as Fastify, which has a body limit and static serving built in
C. Express
X. Other (please specify)

[Answer]: A

## Q3. What format should log lines use?

A. One JSON object per line (machine-readable)
B. Plain text lines that people read easily (for example `GET /api/todos 200 3ms`)
X. Other (please specify)

[Answer]: A

## Q4. How should the 1-second speed target (NFR1) be checked?

A. An automated Vitest test seeds 200 todos and asserts that the list and create API calls each answer within 200 ms on a developer machine. The 1-second page target is checked by hand once.
B. Check it by hand only
C. Add a separate load-testing tool
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- Q1: Node.js 22 LTS is the minimum version, recorded in `package.json` `engines`.
- Q2: The service uses the built-in `node:http` module with no web framework, so there are no runtime dependencies.
- Q3: Logs are one JSON object per line on standard output. Todo text is never logged.
- Q4: An automated Vitest test seeds 200 todos and checks that the list and create API calls each answer within 200 ms. The 1-second page target is checked by hand once.
- Also carried in: no sign-in, which is an accepted risk (NFR4). The service checks every input itself (NFR5). No accepted change is lost, through save-before-success and the temp-file rename (NFR6). Coverage is 80% (NFR8). The supported browsers are current Chrome, Edge, Firefox and Safari (NFR9).

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
