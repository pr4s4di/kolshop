import { defineConfig, devices } from "@playwright/test";

/**
 * KolShop E2E configuration.
 * The webServer targets the Next.js dev server at port 3000. Next 16 only
 * allows one dev server per repo, so when one is already running (the usual
 * case) tests reuse it; otherwise Playwright boots one via the webServer
 * command. For closer-to-production runs, swap the command for
 * `npm run build && npm run start`.
 */
const port = process.env.PORT || 3000;
const baseURL = `http://localhost:${port}`;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        // Point at a system Chromium when the Playwright build is not
        // downloaded (set PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH).
        launchOptions: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
          ? {
              executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
              args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"],
            }
          : undefined,
      },
    },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
    // Firefox disabled: Playwright's Firefox Nightly 157 fails to launch on
    // macOS 26+ ("Could not find profile folder", even with an existing
    // profile dir). Re-enable when a fixed build ships:
    // { name: "firefox", use: { ...devices["Desktop Firefox"] } },
  ],
  webServer: {
    command: `npm run dev -- -p ${port}`,
    url: baseURL,
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
