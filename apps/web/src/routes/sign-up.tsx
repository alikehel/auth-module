import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { AuthPage } from "@/components/auth-page";
import { SignUpForm } from "@/components/sign-up-form";
import { requireVisitor } from "@/lib/auth";
import { usePageTitle } from "@/lib/dom";

export const Route = createFileRoute("/sign-up")({
    beforeLoad: ({ context }) => requireVisitor(context.queryClient),
    component: SignUpPage,
});

function SignUpPage() {
    const navigate = useNavigate();
    usePageTitle("Create an account");

    return (
        <AuthPage
            title="Create an account"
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
