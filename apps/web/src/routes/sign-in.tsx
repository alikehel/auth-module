import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { AuthPage } from "@/features/auth/components/auth-page";
import { SignInForm } from "@/features/auth/components/sign-in-form";
import { requireVisitor } from "@/features/auth/api/current-user";
import { usePageTitle } from "@/hooks/use-page-title";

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
                        Sign up
                    </Link>
                </p>
            }
        >
            <SignInForm onSignedIn={() => void navigate({ to: "/" })} />
        </AuthPage>
    );
}
