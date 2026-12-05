import { expect, test } from "./fixtures";
import { signIn } from "./forms";

test.describe("sign in", () => {
    test("opens the application page with the right password", async ({ page, account }) => {
        await signIn(page, account.email, account.password);

        await expect(page).toHaveURL("/");
        await expect(page.getByText(`Signed in as ${account.name}`)).toBeVisible();
    });

    test("refuses a wrong password with one generic message", async ({ page, account }) => {
        await signIn(page, account.email, "wrong-password-1");

        await expect(page.getByRole("alert")).toHaveText("Invalid email or password.");
        await expect(page).toHaveURL("/sign-in");
        // What was typed stays, so the user can fix it.
        await expect(page.getByLabel("Email")).toHaveValue(account.email);
    });
});
