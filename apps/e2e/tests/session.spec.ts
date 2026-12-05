import { expect, test } from "./fixtures";
import { signIn } from "./forms";

test.describe("the application page", () => {
    test("sends a visitor to sign in", async ({ page }) => {
        await page.goto("/");

        await expect(page).toHaveURL("/sign-in");
    });

    test("stays open after a reload", async ({ signedInPage: page }) => {
        await page.goto("/");
        await page.reload();

        await expect(page).toHaveURL("/");
        await expect(
            page.getByRole("heading", { name: "Welcome to the application." }),
        ).toBeVisible();
    });

    test("is where a signed-in user lands from the sign-in and sign-up pages", async ({
        signedInPage: page,
    }) => {
        await page.goto("/sign-in");
        await expect(page).toHaveURL("/");

        await page.goto("/sign-up");
        await expect(page).toHaveURL("/");
    });

    test("closes on sign out, and stays closed", async ({ page, account }) => {
        // Its own session, signed in here: signing out ends it on the server, and the other tests
        // of this worker share the one from the fixture.
        await signIn(page, account.email, account.password);
        await expect(page).toHaveURL("/");

        await page.getByRole("button", { name: "Sign out" }).click();
        await expect(page).toHaveURL("/sign-in");

        await page.goto("/");
        await expect(page).toHaveURL("/sign-in");
    });
});
