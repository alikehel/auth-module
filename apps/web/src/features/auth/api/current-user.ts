import type { User } from "@auth-module/shared";
import { type QueryClient, queryOptions } from "@tanstack/react-query";
import { redirect } from "@tanstack/react-router";
import { api, ApiError } from "@/lib/api";

/**
 * Who is signed in, or `null` for a visitor. This query is the only place the app keeps that:
 * the session itself is a cookie that scripts cannot read.
 */
export const currentUserQuery = queryOptions({
    queryKey: ["current-user"],
    queryFn: async (): Promise<User | null> => {
        try {
            return await api<User>("/users/me");
        } catch (error) {
            // Only a 401 means "visitor". Anything else is a failure and must not look like being signed out.
            if (error instanceof ApiError && error.status === 401) {
                return null;
            }
            throw error;
        }
    },
    retry: 1,
    // Long enough that the page does not ask again right after its route guard did.
    staleTime: 10_000,
});

/** Route guard for pages that need a session. Runs before the page renders. */
export async function requireUser(queryClient: QueryClient): Promise<User> {
    const user = await queryClient.ensureQueryData(currentUserQuery);
    if (!user) {
        throw redirect({ to: "/sign-in" });
    }
    return user;
}

/** Route guard for the sign-in and sign-up pages: a signed-in user has no business there. */
export async function requireVisitor(queryClient: QueryClient): Promise<void> {
    const user = await queryClient.ensureQueryData(currentUserQuery);
    if (user) {
        throw redirect({ to: "/" });
    }
}
