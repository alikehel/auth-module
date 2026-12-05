import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { AuthPage } from "@/components/auth-page";
import { SignInForm } from "@/components/sign-in-form";
import { requireVisitor } from "@/lib/auth";
import { usePageTitle } from "@/lib/dom";

export const Route = createFileRoute("/sign-in")({
    beforeLoad: ({ context }) => requireVisitor(context.queryClient),
    component: SignInPage,
});

function SignInPage() {
    const navigate = useNavigate();
    usePageTitle("Sign in");

    return (
        <AuthPage
            title="Sign in"
            description="Enter your email and password."
            footer={
                <p>
                    New here?{" "}
                    <Link to="/sign-up" className="text-foreground underline underline-offset-4">
                        Create an account
                    </Link>
                </p>
            }
        >
            <SignInForm onSignedIn={() => void navigate({ to: "/" })} />
        </AuthPage>
    );
}
