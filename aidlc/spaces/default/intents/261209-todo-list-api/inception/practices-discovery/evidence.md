# Practices Discovery Evidence


> Final integration after the interview. Collaborators are off for this scope, so the
> lead (aidlc-pipeline-deploy-agent) worked alone and no support reviews exist.

## What was inspected

| Source | Finding |
|--------|---------|
| `aidlc/spaces/default/memory/org.md` | Framework defaults for all five sections: trunk-based on `main` with squash-merged Bolts; walking skeleton when the scope has `skeleton: on`; test-after with an 80% line-coverage floor and CI before merge for `feature` scope; deploy on merge to staging with manual production approval; Prettier/ESLint for TS. Treated as suggested defaults, not team facts. |
| `aidlc/spaces/default/memory/team.md` | All sections empty — no affirmed baseline; this is a first run, not a re-run. |
| `aidlc/spaces/default/memory/project.md` | Tech Stack: TypeScript on Node.js, Vitest for tests, no external database (in-memory or local JSON file). |
| `aidlc/spaces/default/memory/phases/inception.md` | Inception guardrails (testable requirements, traceability); no practice-specific rules. |
| Repository root | Greenfield: only `.claude/`, `aidlc/`, `.gitignore`; one commit (`Set up AI-DLC 2.11.5 for Claude Code`) on `main`; no source, `package.json`, CI config, lint/format config or deployment config. |
| `<record>/aidlc-state.md` | Project type Greenfield, scope `feature`, Test Strategy Standard, Construction checkpoints enabled, iteration unit-major, serial execution. |
| `<record>/ideation/approval-handoff/initiative-brief.md` | Small internal team, one shared list, five actions plus a simple web page, data must survive restarts, delivery order create+list then complete then the rest, one-week target with date slipping rather than scope. |

## What was inferred

- **Way of Working**: trunk-based on `main` fits a small team with one repo and no existing branches; integration branch `main` (the only branch that exists, and the org default).
- **Walking Skeleton**: a first end-to-end slice (page → service → JSON file → list after restart) mirrors the agreed delivery order; whether the scope actually turns the skeleton ceremony on is for the team to confirm.
- **Testing Posture**: test-after with Vitest and an 80% line floor, from the org default for `feature` scope plus the project's named test tool. No evidence of a test-first preference.
- **Deployment**: the org's staging/production default does not fit yet — no hosted target exists, and the stack choice (local JSON file) implies a single local or internal-machine run. Drafted as "merge to `main` is releasable, smoke-checked, rollback by previous commit".
- **Code Style**: Prettier + ESLint with strict TypeScript, from the org default; no project config exists to defer to.
- **Hard constraints**: none stated by a human, so `discovered-rules.md` holds `None.` under both headings.

## Interview decisions

All six questions were answered with the suggested option A, and the person confirmed
the consolidated summary as "Looks correct".

| Question | Answer | Effect on the practices |
|----------|--------|-------------------------|
| Q1. How changes reach `main` | A — short-lived branches, each squash-merged into `main` as one commit | Way of Working affirmed: trunk-based, squash merge, integration branch `main`. No pull-request review step. |
| Q2. Thin end-to-end slice first | A — yes | Walking Skeleton affirmed: add a todo on the page, save it, see it after a restart. |
| Q3. Test timing and coverage | A — each part then its tests; at least 80% line coverage; all tests pass before merging | Testing Posture: Methodology `test-after`, 80% line floor, all-pass merge gate. |
| Q4. How the service runs and is released | A — locally or on one internal machine; anything merged must start and pass a quick check | Deployment: no hosted target; merge-to-`main` smoke check. |
| Q5. Code style tools | A — Prettier, ESLint, strict TypeScript; lint passes before merging | Code Style affirmed. |
| Q6. Hard always/never rules | A — none beyond the answers above | `discovered-rules.md` holds `None.` under both headings. |

## Unresolved uncertainty

- **CI service**: no CI service was named. The "all tests pass" and "lint passes" merge gates are affirmed, but where they run (a local run before merge or a hosted CI such as GitHub Actions) is unspecified; the org default of CI execution before merge is not yet backed by a configured service.
- **Data-file backup**: the approach for backing up the local JSON data file (for example before a version that changes its format starts) was not discussed; the drafted backup step was left out of the affirmed practices.
- **Run location**: the team chose "locally or on one internal machine" without saying which; the quick check applies to either.
- **Release approval**: no approval step before a new version replaces a running one was named; with Q6 stating no hard rules, none is recorded.
- **Formatting preferences**: no specific Prettier options (indent, quotes, semicolons) were named; Prettier defaults apply until the team says otherwise.
