import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { BusyButton } from "@/components/form/busy-button";
import { FormAlert } from "@/components/form/form-alert";
import { currentUserQuery, requireUser } from "@/features/auth/api/current-user";
import { signOut } from "@/features/auth/api/sign-out";
import { usePageTitle } from "@/hooks/use-page-title";

export const Route = createFileRoute("/")({
    beforeLoad: async ({ context }) => {
        await requireUser(context.queryClient);
    },
    component: ApplicationPage,
});

function ApplicationPage() {
    const queryClient = useQueryClient();
    const navigate = useNavigate();
    const { data: user } = useQuery(currentUserQuery);
    const [isSigningOut, setIsSigningOut] = useState(false);
    const [failure, setFailure] = useState<string>();
    usePageTitle("Application");

    // The one way out of this page: the user signed out here, or the session ended (expired,
    // or signed out in another tab) and the next check came back as a visitor.
    useEffect(() => {
        if (user === null) {
            void navigate({ to: "/sign-in" });
        }
    }, [user, navigate]);

    if (!user) {
        return null;
    }

    async function handleSignOut() {
        setIsSigningOut(true);
        setFailure(undefined);
        try {
            await signOut(queryClient);
        } catch {
            setFailure("Could not sign out. Check your connection and try again.");
            setIsSigningOut(false);
        }
    }

    return (
        <main className="flex min-h-svh items-center justify-center p-6">
            <div className="flex w-full max-w-sm flex-col items-center gap-6 text-center">
                <div className="flex flex-col gap-2">
                    <h1 className="text-3xl font-semibold tracking-tight">
                        Welcome to the application.
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        Signed in as <span className="text-foreground">{user.name}</span> (
                        {user.email})
                    </p>
                </div>
                <FormAlert message={failure} />
                <BusyButton
                    variant="outline"
                    onClick={handleSignOut}
                    isBusy={isSigningOut}
                    busyLabel="Signing out…"
                >
                    Sign out
                </BusyButton>
            </div>
        </main>
    );
}
