import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vite-plus/test";
import { currentUserQuery } from "@/features/auth/api/current-user";
import { ada, answerWith, onlyRequest, renderWithClient } from "@/test/support";
import { SignInForm } from "./sign-in-form";

function setup() {
    const onSignedIn = vi.fn();
    const { queryClient } = renderWithClient(<SignInForm onSignedIn={onSignedIn} />);
    return { user: userEvent.setup(), onSignedIn, queryClient };
}

async function signInAs(
    user: ReturnType<typeof userEvent.setup>,
    password = "Analytical-Engine-1843",
) {
    await user.type(screen.getByLabelText("Email"), "ada@example.com");
    await user.type(screen.getByLabelText("Password"), password);
    await user.click(screen.getByRole("button", { name: "Sign in" }));
}

const alerts = () => screen.queryAllByRole("alert").map((alert) => alert.textContent);

describe("the sign-in form", () => {
    it("signs the user in and remembers who they are", async () => {
        const fetchMock = answerWith({ status: 200, body: ada });
        const { user, onSignedIn, queryClient } = setup();

        await signInAs(user);

        await waitFor(() => expect(onSignedIn).toHaveBeenCalledOnce());
        expect(onlyRequest(fetchMock)).toEqual({
            url: "/api/auth/sign-in",
            method: "POST",
            body: { email: "ada@example.com", password: "Analytical-Engine-1843" },
        });
        expect(queryClient.getQueryData(currentUserQuery.queryKey)).toEqual(ada);
    });

    it("gives one answer for a wrong email or a wrong password, and keeps what was typed", async () => {
        answerWith({
            status: 401,
            body: {
                statusCode: 401,
                error: "Unauthorized",
                message: "nope",
                errorCode: "invalid_credentials",
            },
        });
        const { user, onSignedIn } = setup();

        await signInAs(user, "wrong-password-1");

        await waitFor(() => expect(alerts()).toEqual(["Invalid email or password."]));
        expect((screen.getByLabelText("Email") as HTMLInputElement).value).toBe("ada@example.com");
        expect(onSignedIn).not.toHaveBeenCalled();
    });

    it("accepts a password the sign-up rules would refuse, because only the API can judge it", async () => {
        const fetchMock = answerWith({ status: 200, body: ada });
        const { user, onSignedIn } = setup();

        await signInAs(user, "old");

        await waitFor(() => expect(onSignedIn).toHaveBeenCalledOnce());
        expect(fetchMock).toHaveBeenCalledOnce();
    });

    it("sends nothing when the form is empty", async () => {
        const fetchMock = answerWith({ status: 200, body: ada });
        const { user } = setup();

        await user.click(screen.getByRole("button", { name: "Sign in" }));

        expect(fetchMock).not.toHaveBeenCalled();
        expect(alerts()).toEqual(["Enter a valid email address", "Enter your password"]);
    });

    it("says how long to wait when there were too many attempts", async () => {
        answerWith({
            status: 429,
            headers: { "Retry-After": "45" },
            body: {
                statusCode: 429,
                error: "Too Many Requests",
                message: "slow down",
                errorCode: "rate_limited",
            },
        });
        const { user } = setup();

        await signInAs(user);

        await waitFor(() =>
            expect(alerts()).toEqual(["Too many attempts. Try again in a minute."]),
        );
    });

    it("says so when the server cannot be reached", async () => {
        answerWith(new TypeError("Failed to fetch"));
        const { user } = setup();

        await signInAs(user);

        await waitFor(() =>
            expect(alerts()).toEqual([
                "Could not reach the server. Check your connection and try again.",
            ]),
        );
    });

    it("does not show an error page from a proxy as if it were the API's answer", async () => {
        vi.stubGlobal(
            "fetch",
            vi.fn(async () => new Response("<html>Bad Gateway</html>", { status: 502 })),
        );
        const { user } = setup();

        await signInAs(user);

        await waitFor(() => expect(alerts()).toEqual(["Something went wrong. Try again."]));
    });
});
