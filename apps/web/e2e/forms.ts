import type { Page } from "@playwright/test";
import type { Account } from "./fixtures";

/** Opens the sign-up page, fills the form and sends it. */
export async function signUp(page: Page, account: Account): Promise<void> {
    await page.goto("/sign-up");
    await page.getByLabel("Name").fill(account.name);
    await page.getByLabel("Email").fill(account.email);
    await page.getByLabel("Password", { exact: true }).fill(account.password);
    await page.getByLabel("Confirm password").fill(account.password);
    await page.getByRole("button", { name: "Create account" }).click();
}

/** Opens the sign-in page, fills the form and sends it. */
export async function signIn(page: Page, email: string, password: string): Promise<void> {
    await page.goto("/sign-in");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password", { exact: true }).fill(password);
    await page.getByRole("button", { name: "Sign in" }).click();
}
