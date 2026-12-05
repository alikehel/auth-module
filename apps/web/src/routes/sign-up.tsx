import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { AuthPage } from "@/features/auth/components/auth-page";
import { SignUpForm } from "@/features/auth/components/sign-up-form";
import { requireVisitor } from "@/features/auth/api/current-user";
import { usePageTitle } from "@/hooks/use-page-title";

export const Route = createFileRoute("/sign-up")({
    beforeLoad: ({ context }) => requireVisitor(context.queryClient),
    component: SignUpPage,
});

function SignUpPage() {
    const navigate = useNavigate();
    usePageTitle("Sign up");

    return (
        <AuthPage
            title="Sign up"
            description="Enter your details to get started."
            footer={
                <p>
                    Already have an account?{" "}
                    <Link to="/sign-in" className="text-foreground underline underline-offset-4">
                        Sign in
                    </Link>
                </p>
            }
        >
            <SignUpForm onSignedUp={() => void navigate({ to: "/" })} />
        </AuthPage>
    );
}
