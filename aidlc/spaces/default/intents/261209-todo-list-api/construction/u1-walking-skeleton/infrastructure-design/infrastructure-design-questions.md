# Infrastructure Design Questions — U1 `u1-walking-skeleton`

The team runs the service locally or on one internal machine with npm scripts, with no cloud target (`team.md` Deployment). The NFR design in `construction/u1-walking-skeleton/nfr-design/` fixes everything else. That leaves two choices.

## Q1. Where should the merge check (`npm run verify`) run?

A. GitHub Actions on every pull request and push to `main` (the code is already on GitHub). A failing check blocks the merge.
B. Locally only. Each person runs `npm run verify` before merging.
X. Other (please specify)

[Answer]: A

## Q2. How should the service be kept running on the internal machine?

A. Plain `npm start` in a terminal. The README also gives an optional systemd unit for anyone who wants it to restart on its own.
B. Run it under a process manager such as pm2.
C. Run it in a Docker container.
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- Q1: A GitHub Actions workflow runs `npm ci` and `npm run verify` on Node.js 22 for every pull request and every push to `main`. A failing run blocks the merge.
- Q2: The service is started with `npm start` on the internal machine. The README gives an optional systemd unit for automatic restart.
- Unchanged: there is no cloud, container or database, and no secrets are needed in CI. Rollback means checking out the previous `main` commit and restarting. Monitoring is the JSON log on standard output, with no alerts.

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
