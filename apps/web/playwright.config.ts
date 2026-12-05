import { defineConfig, devices } from "@playwright/test";

/**
 * The browser journey runs against a running app: the Docker stack by default
 * (`docker compose up --build`), or any other address given in E2E_BASE_URL.
 */
export default defineConfig({
    testDir: "e2e",
    forbidOnly: Boolean(process.env.CI),
    retries: process.env.CI ? 1 : 0,
    reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
    use: {
        baseURL: process.env.E2E_BASE_URL ?? "http://localhost:8080",
        trace: "retain-on-failure",
    },
    projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
