import { type Page, test as base } from "@playwright/test";

export interface Account {
    name: string;
    email: string;
    password: string;
}

/** A new address on every call, so the tests can run again and again against the same database. */
export function newAccount(label: string): Account {
    const unique = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    return {
        name: "Ada Lovelace",
        email: `${label}-${unique}@example.com`,
        password: "Analytical-Engine-1843",
    };
}

type Session = Awaited<ReturnType<import("@playwright/test").APIRequestContext["storageState"]>>;

interface TestFixtures {
    /** A page whose browser already holds the worker account's session. */
    signedInPage: Page;
}

interface WorkerFixtures {
    /** An account that exists before the test starts, signed up once per run through the API. */
    account: Account & { session: Session };
}

export const test = base.extend<TestFixtures, WorkerFixtures>({
    account: [
        async ({ playwright }, use, workerInfo) => {
            const api = await playwright.request.newContext({
                baseURL: workerInfo.project.use.baseURL,
            });
            const account = newAccount(`worker-${workerInfo.workerIndex}`);
            const response = await api.post("/api/auth/sign-up", { data: account });
            if (response.status() === 429) {
                throw new Error(
                    "The API's sign-up limit (10 per 15 minutes per address) is used up by earlier runs. " +
                        "Start the stack with a higher one: `RATE_LIMIT_SIGN_UP=1000 docker compose up --build`.",
                );
            }
            if (response.status() !== 201) {
                throw new Error(
                    `Could not sign up the shared account: ${response.status()} ${await response.text()}`,
                );
            }
            // The cookie the API set. Tests that only need to be signed in start from it.
            const session = await api.storageState();
            await api.dispose();

            await use({ ...account, session });
        },
        { scope: "worker" },
    ],

    signedInPage: async ({ browser, baseURL, account }, use) => {
        const context = await browser.newContext({ baseURL, storageState: account.session });
        await use(await context.newPage());
        await context.close();
    },
});

export { expect } from "@playwright/test";
