import { expect, newAccount, test } from "./fixtures";
import { signUp } from "./forms";

test.describe("sign up", () => {
    test("opens the application page for the new user", async ({ page }) => {
        const account = newAccount("sign-up");

        await signUp(page, account);

        await expect(page).toHaveURL("/");
        await expect(
            page.getByRole("heading", { name: "Welcome to the application." }),
        ).toBeVisible();
        await expect(page.getByText(`Signed in as ${account.name}`)).toBeVisible();
    });

    test("keeps the session in a cookie that scripts cannot read", async ({
        signedInPage: page,
    }) => {
        await page.goto("/");
        await expect(page).toHaveURL("/");

        const cookies = await page.context().cookies();
        const session = cookies.find((cookie) => /^(__Host-)?sid$/.test(cookie.name));
        expect(session).toMatchObject({ httpOnly: true, sameSite: "Lax", path: "/" });
        expect(await page.evaluate(() => document.cookie)).not.toContain("sid=");
    });

    test("points to sign in when the email already has an account", async ({ page, account }) => {
        await signUp(page, { ...newAccount("taken"), email: account.email });

        await expect(page.getByRole("alert")).toHaveText(
            "This email already has an account. Sign in instead.",
        );
        await expect(page.getByLabel("Email")).toBeFocused();
        await expect(page).toHaveURL("/sign-up");
    });

    test("names a broken rule without sending anything", async ({ page }) => {
        const requests: string[] = [];
        page.on("request", (request) => {
            if (request.method() === "POST") {
                requests.push(request.url());
            }
        });

        await signUp(page, { ...newAccount("weak"), password: "short" });

        await expect(page.getByRole("alert")).toHaveText("Use at least 8 characters");
        expect(requests).toEqual([]);
    });
});
