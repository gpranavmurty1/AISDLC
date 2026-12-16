import { defineConfig } from "vitest/config";

// Service code runs under Node. Page tests (src/web/**) run under happy-dom: each of those files
// starts with a `@vitest-environment happy-dom` docblock. Vitest 4+ removed `environmentMatchGlobs`,
// and the `projects` replacement ignores the command-line `--exclude` that keeps the perf test out
// of the coverage run.
export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      // Entry points are wiring only: the restart check exercises src/main.ts and the page tests
      // drive src/web/app.ts directly. The perf test is timing, not behaviour.
      exclude: ["src/main.ts", "src/web/main.ts", "src/**/*.test.ts"],
      reporter: ["text", "text-summary", "html"],
      thresholds: {
        lines: 80,
      },
    },
  },
});
