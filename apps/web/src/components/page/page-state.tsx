import { Link, useRouter } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

function PageState({ children }: { children: ReactNode }) {
    return (
        <main className="flex min-h-svh flex-col items-center justify-center gap-4 p-6 text-center">
            {children}
        </main>
    );
}

/** Shown while a route guard is still asking the API who is signed in. */
export function PagePending() {
    return (
        <PageState>
            <Spinner className="size-5 text-muted-foreground" aria-label="Loading" />
        </PageState>
    );
}

/** Shown when a page could not load, most often because the API could not be reached. */
export function PageError() {
    const router = useRouter();
    return (
        <PageState>
            <h1 className="text-xl font-semibold tracking-tight">Something went wrong.</h1>
            <p className="text-sm text-muted-foreground">
                The page could not be loaded. Check your connection.
            </p>
            <Button variant="outline" onClick={() => void router.invalidate()}>
                Try again
            </Button>
        </PageState>
    );
}

export function PageNotFound() {
    return (
        <PageState>
            <h1 className="text-xl font-semibold tracking-tight">Page not found.</h1>
            <Button variant="outline" asChild>
                <Link to="/">Go to the application</Link>
            </Button>
        </PageState>
    );
}
