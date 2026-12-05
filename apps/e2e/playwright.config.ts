import { defineConfig, devices } from "@playwright/test";

const isCI = Boolean(process.env.CI);

/**
 * Browser tests against a running app. Nothing is mocked: the pages, the web server, the API and
 * MongoDB are the real ones. The app is the Docker stack by default (`docker compose up --build`),
 * or any other address given in E2E_BASE_URL, which is why there is no `webServer` entry here.
 */
export default defineConfig({
    testDir: "tests",
    testMatch: "**/*.spec.ts",

    forbidOnly: isCI,
    retries: isCI ? 2 : 0,
    // One worker, so one shared account per run. Sign-ups are rate limited per address, and these
    // tests are one address. For repeated runs, start the stack with RATE_LIMIT_SIGN_UP raised.
    workers: 1,

    reporter: isCI ? [["html", { open: "never" }], ["github"]] : [["list"]],

    timeout: 30_000,
    expect: { timeout: 5_000 },

    use: {
        baseURL: process.env.E2E_BASE_URL ?? "http://localhost:8080",
        actionTimeout: 10_000,
        navigationTimeout: 15_000,
        trace: "on-first-retry",
        screenshot: "only-on-failure",
        locale: "en-US",
    },

    // One browser on purpose: every extra project signs up more accounts against the same limit.
    projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
