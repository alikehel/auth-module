import { expect, test } from "@playwright/test";

const PASSWORD = "Analytical-Engine-1843";

test("a visitor signs up, signs out and signs in again", async ({ page, context }) => {
    // A new address on every run, so the journey can run again against the same database.
    const email = `ada-${Date.now()}@example.com`;

    await test.step("the application page sends a visitor to sign in", async () => {
        await page.goto("/");
        await expect(page).toHaveURL("/sign-in");
    });

    await test.step("signing up opens the application page", async () => {
        await page.getByRole("link", { name: "Create an account" }).click();
        await page.getByLabel("Name").fill("Ada Lovelace");
        await page.getByLabel("Email").fill(email);
        await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
        await page.getByLabel("Confirm password").fill(PASSWORD);
        await page.getByRole("button", { name: "Create account" }).click();

        await expect(page).toHaveURL("/");
        await expect(
            page.getByRole("heading", { name: "Welcome to the application." }),
        ).toBeVisible();
        await expect(page.getByText("Signed in as Ada Lovelace")).toBeVisible();
    });

    await test.step("the session lives in a cookie that scripts cannot read", async () => {
        const cookies = await context.cookies();
        const session = cookies.find((cookie) => /^(__Host-)?sid$/.test(cookie.name));
        expect(session).toMatchObject({ httpOnly: true, sameSite: "Lax", path: "/" });
        expect(await page.evaluate(() => document.cookie)).not.toContain("sid=");
    });

    await test.step("the session survives a reload, and a signed-in user skips the forms", async () => {
        await page.reload();
        await expect(
            page.getByRole("heading", { name: "Welcome to the application." }),
        ).toBeVisible();

        await page.goto("/sign-in");
        await expect(page).toHaveURL("/");
        await page.goto("/sign-up");
        await expect(page).toHaveURL("/");
    });

    await test.step("signing out closes the application page", async () => {
        await page.getByRole("button", { name: "Sign out" }).click();
        await expect(page).toHaveURL("/sign-in");

        await page.goto("/");
        await expect(page).toHaveURL("/sign-in");
    });

    await test.step("a wrong password is refused with one generic message", async () => {
        await page.getByLabel("Email").fill(email);
        await page.getByLabel("Password", { exact: true }).fill("wrong-password-1");
        await page.getByRole("button", { name: "Sign in" }).click();

        await expect(page.getByRole("alert")).toHaveText("Invalid email or password.");
        await expect(page).toHaveURL("/sign-in");
    });

    await test.step("the right password signs in", async () => {
        await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
        await page.getByRole("button", { name: "Sign in" }).click();

        await expect(page).toHaveURL("/");
        await expect(page.getByText("Signed in as Ada Lovelace")).toBeVisible();
    });
});

test("signing up with a taken email points to sign in", async ({ page }) => {
    const email = `grace-${Date.now()}@example.com`;
    const signUp = async () => {
        await page.goto("/sign-up");
        await page.getByLabel("Name").fill("Grace Hopper");
        await page.getByLabel("Email").fill(email);
        await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
        await page.getByLabel("Confirm password").fill(PASSWORD);
        await page.getByRole("button", { name: "Create account" }).click();
    };

    await signUp();
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL("/sign-in");
    await signUp();

    await expect(page.getByRole("alert")).toHaveText(
        "This email already has an account. Sign in instead.",
    );
    await expect(page.getByLabel("Email")).toBeFocused();
});
