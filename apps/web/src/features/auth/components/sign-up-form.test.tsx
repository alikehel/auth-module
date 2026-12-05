import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vite-plus/test";
import { currentUserQuery } from "@/features/auth/api/current-user";
import { ada, answerWith, onlyRequest, renderWithClient } from "@/test/support";
import { SignUpForm } from "./sign-up-form";

const PASSWORD = "Analytical-Engine-1843";

function setup() {
    const onSignedUp = vi.fn();
    const { queryClient } = renderWithClient(<SignUpForm onSignedUp={onSignedUp} />);
    return { user: userEvent.setup(), onSignedUp, queryClient };
}

async function fillIn(user: ReturnType<typeof userEvent.setup>, confirmPassword = PASSWORD) {
    await user.type(screen.getByLabelText("Name"), "Ada Lovelace");
    await user.type(screen.getByLabelText("Email"), "ada@example.com");
    await user.type(screen.getByLabelText("Password"), PASSWORD);
    await user.type(screen.getByLabelText("Confirm password"), confirmPassword);
}

const submit = (user: ReturnType<typeof userEvent.setup>) =>
    user.click(screen.getByRole("button", { name: "Sign up" }));

const alerts = () => screen.queryAllByRole("alert").map((alert) => alert.textContent);

describe("the sign-up form", () => {
    it("signs the user up with name, email and password, and never sends the second password", async () => {
        const fetchMock = answerWith({ status: 201, body: ada });
        const { user, onSignedUp, queryClient } = setup();

        await fillIn(user);
        await submit(user);

        await waitFor(() => expect(onSignedUp).toHaveBeenCalledOnce());
        expect(onlyRequest(fetchMock)).toEqual({
            url: "/api/auth/sign-up",
            method: "POST",
            body: { name: "Ada Lovelace", email: "ada@example.com", password: PASSWORD },
        });
        expect(queryClient.getQueryData(currentUserQuery.queryKey)).toEqual(ada);
    });

    it("says which rule a field breaks once the user leaves it, not while they type", async () => {
        const { user } = setup();

        await user.type(screen.getByLabelText("Name"), "Al");
        expect(alerts()).toEqual([]);

        await user.tab();
        expect(alerts()).toEqual(["Use at least 3 characters"]);
        expect(screen.getByLabelText("Name").getAttribute("aria-invalid")).toBe("true");
    });

    it("ticks each password rule as soon as it is met", async () => {
        const { user } = setup();
        const rule = (label: string) =>
            screen.getByText(label).closest("li")?.getAttribute("data-met");

        await user.type(screen.getByLabelText("Password"), "abc1");

        expect(rule("At least one letter")).toBe("true");
        expect(rule("At least one number")).toBe("true");
        expect(rule("At least 8 characters")).toBe("false");
        expect(rule("At least one special character")).toBe("false");
    });

    it("sends nothing while the two passwords differ", async () => {
        const fetchMock = answerWith({ status: 201, body: ada });
        const { user, onSignedUp } = setup();

        await fillIn(user, "Analytical-Engine-1844");
        await submit(user);

        expect(alerts()).toEqual(["Enter the same password in both fields"]);
        expect(fetchMock).not.toHaveBeenCalled();
        expect(onSignedUp).not.toHaveBeenCalled();
    });

    it("sends nothing when the form is empty, and moves focus to the first broken field", async () => {
        const fetchMock = answerWith({ status: 201, body: ada });
        const { user } = setup();

        await submit(user);

        expect(fetchMock).not.toHaveBeenCalled();
        expect(alerts()).toHaveLength(3);
        await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText("Name")));
    });

    it("puts a taken email under the email field and moves focus there", async () => {
        answerWith({
            status: 409,
            body: {
                statusCode: 409,
                error: "Conflict",
                message: "taken",
                errorCode: "email_taken",
            },
        });
        const { user, onSignedUp } = setup();

        await fillIn(user);
        await submit(user);

        await waitFor(() =>
            expect(alerts()).toEqual(["This email already has an account. Sign in instead."]),
        );
        await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText("Email")));
        expect(onSignedUp).not.toHaveBeenCalled();

        // The message belongs to the address that was refused, so it goes when the address changes.
        await user.type(screen.getByLabelText("Email"), "x");
        expect(alerts()).toEqual([]);
    });

    it("puts what the API says about a field under that field", async () => {
        answerWith({
            status: 400,
            body: {
                statusCode: 400,
                error: "Bad Request",
                message: "Validation failed",
                errorCode: "validation_failed",
                issues: [{ path: "name", message: "Use at most 100 characters" }],
            },
        });
        const { user } = setup();

        await fillIn(user);
        await submit(user);

        await waitFor(() => expect(alerts()).toEqual(["Use at most 100 characters"]));
        expect(screen.getByLabelText("Name").getAttribute("aria-invalid")).toBe("true");
    });

    it("says how long to wait when there were too many attempts", async () => {
        answerWith({
            status: 429,
            headers: { "Retry-After": "540" },
            body: {
                statusCode: 429,
                error: "Too Many Requests",
                message: "slow down",
                errorCode: "rate_limited",
            },
        });
        const { user } = setup();

        await fillIn(user);
        await submit(user);

        await waitFor(() =>
            expect(alerts()).toEqual(["Too many attempts. Try again in 9 minutes."]),
        );
    });

    it("ignores a second submit while the first is still in flight", async () => {
        let finish!: (answer: { status: number; body: unknown }) => void;
        const fetchMock = answerWith(new Promise((resolve) => (finish = resolve)));
        const { user, onSignedUp } = setup();

        await fillIn(user);
        await submit(user);

        const button = screen.getByRole("button", {
            name: "Signing up…",
        }) as HTMLButtonElement;
        expect(button.disabled).toBe(true);
        await user.click(button);
        await user.type(screen.getByLabelText("Name"), "{Enter}");
        expect(fetchMock).toHaveBeenCalledOnce();

        finish({ status: 201, body: ada });
        await waitFor(() => expect(onSignedUp).toHaveBeenCalledOnce());
    });

    it("shows and hides the password on request", async () => {
        const { user } = setup();
        const password = screen.getByLabelText("Password");
        expect(password.getAttribute("type")).toBe("password");

        await user.click(screen.getAllByRole("button", { name: "Show password" })[0]);
        expect(password.getAttribute("type")).toBe("text");

        await user.click(screen.getByRole("button", { name: "Hide password" }));
        expect(password.getAttribute("type")).toBe("password");
    });
});
