import { defineConfig, devices } from "@playwright/test";

/**
 * Configuration for running targeted specs against the already-running dev
 * preview at http://127.0.0.1:3100.
 *
 * Deliberate differences from ../../playwright.config.ts:
 * - no `webServer`; that config builds and starts a production server, which
 *   would fight the live dev server for port 3100;
 * - `testDir` is ".", because paths in a Playwright config resolve relative to
 *   the config file's own directory;
 * - output is isolated under test-results/qa-dev.
 *
 * Usage (targeted files only):
 *   npx playwright test --config=tests/e2e/dev.playwright.config.ts \
 *     entry.spec.ts journey.spec.ts plain-and-fallbacks.spec.ts
 *
 * Do not use this config for the comprehensive post-integration suite until
 * the orchestrator confirms the dev server is the intended target.
 */
export default defineConfig({
  testDir: ".",
  outputDir: "../../test-results/qa-dev",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 45_000,
  reporter: [["list"]],
  use: {
    baseURL: "http://127.0.0.1:3100",
    channel: "chrome",
    // Owner directive: all browser automation is headless (no visible Chrome).
    headless: true,
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "desktop",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 900 },
      },
    },
    {
      name: "mobile",
      use: { ...devices["Pixel 7"] },
    },
  ],
});
