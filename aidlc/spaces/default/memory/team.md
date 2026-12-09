# Team-Level Rules

> This team's affirmed practices and corrections. Loaded after `org.md` as
> strict-additive guidance.
> Populated by the practices-discovery affirmation gate. Edit at the gate,
> not directly.

## Way of Working

We work trunk-based on a single `main` branch. Each change goes on a short-lived branch
cut from `main` and is squash-merged back into `main` as one commit; for Construction
Bolts that commit is named after the Bolt, so `main` history reads one commit per
planned Bolt. Commits we ask for outside a Bolt go on the branch we are already on. We
keep no long-lived release or environment branches, and we merge small changes often.

- **Integration branch**: main

## Walking Skeleton

We build a thin end-to-end slice first: the smallest version that runs the whole way
through — the web page adds a todo, the service saves it to the local JSON file, and
the todo still shows in the list after a restart — before the remaining features go
in. The slice is proven by one recorded verification command that exercises that real
end-to-end result, and the team approves it before later Units start.

## Testing Posture

- **Methodology**: test-after
- **Methodology evidence**: Affirmed in the interview (Q3, answer A: "Write each part, then its tests"); matches the org default and the project's named test tool, Vitest. Nobody asked for test-first.
- **Ordering**: For each testable layer, we implement the layer first and then write and run that layer's Vitest tests before moving on to the next layer.
- **Coverage floor**: at least 80% line coverage, measured by Vitest's coverage reporter (Q3).
- **Test strategy**: Standard — unit tests for the todo logic and storage, plus API-level tests for create, list, complete, edit and delete, each covering the happy path and at least two error or edge cases (for example empty text, unknown todo id, unreadable JSON file).
- **Merge gate**: the full Vitest suite runs and all tests pass before anything is merged into `main` (Q3); the coverage floor is never lowered to make a run pass.

## Guard Policy

<!-- Affirmed by the team. Mode: strict, relaxed, or off. Strict here holds for every intent, whatever one person asks in chat; relaxed or off here applies to every intent whose policy came from its scope, unless project.md or the person sets another; changing this line changes it. A section under the retired Change Control heading, written by an earlier release, is still read. -->

## Deployment

The service runs locally or on one internal machine with `npm` scripts, and todos
persist in a local JSON file; there is no cloud or shared hosted target (Q4). Anything
merged to `main` must start cleanly and pass a quick check: the service starts, the
list endpoint answers, and a created todo survives a restart. Rollback means checking
out the previous `main` commit and restarting the service. A staging/production split
with manual production approval applies only if the team later names a hosted target.

## Code Style

We use Prettier for formatting and ESLint with the TypeScript plugin for linting, both
configured at the repository root, with strict TypeScript compiler settings (Q5). Lint
must pass before merge. We follow TypeScript idioms (camelCase for values and
functions, PascalCase for types) and add no project-wide naming rules beyond what the
linter enforces.
## Forbidden

<!-- Team-specific forbidden patterns -->

## Mandated

<!-- Team-specific mandates -->

## Corrections

<!-- Self-learning loop appends here. -->
