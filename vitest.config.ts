import { defineConfig } from "vitest/config";

// Two projects share one coverage run: the service code runs under Node, and the page code
// (src/web/**) runs under happy-dom. Vitest 4+ removed `environmentMatchGlobs`; projects are its
// replacement and give the same per-folder environment split.
export default defineConfig({
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: "node",
          environment: "node",
          include: ["src/**/*.test.ts"],
          exclude: ["src/web/**"],
        },
      },
      {
        extends: true,
        test: {
          name: "web",
          environment: "happy-dom",
          include: ["src/web/**/*.test.ts"],
        },
      },
    ],
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      // Entry points are wiring only: the restart check exercises src/main.ts and the page tests
      // drive src/web/app.ts directly. The perf test is timing, not behaviour.
      exclude: ["src/main.ts", "src/web/main.ts", "src/api/perf.test.ts", "src/**/*.test.ts"],
      reporter: ["text", "text-summary", "html"],
      thresholds: {
        lines: 80,
      },
    },
  },
});
