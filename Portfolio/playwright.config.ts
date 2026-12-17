import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  // One retry absorbs Windows flake where a mid-suite webServer drop or
  // retain-on-failure trace ENOENT cascades into CONNECTION_REFUSED.
  retries: 1,
  timeout: 45_000,
  reporter: [["list"]],
  use: {
    baseURL: "http://127.0.0.1:3100",
    channel: "chrome",
    // Owner directive: never open visible browser windows (tests or captures).
    headless: true,
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } },
    },
    {
      name: "mobile",
      use: { ...devices["Pixel 7"] },
    },
  ],
  webServer: {
    command: "npm run build && npm run start -- -p 3100",
    url: "http://127.0.0.1:3100",
    timeout: 240_000,
    // Local polish passes often keep a production server on :3100 for captures.
    reuseExistingServer: !process.env.CI,
  },
});
