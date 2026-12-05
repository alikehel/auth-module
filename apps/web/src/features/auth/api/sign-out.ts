import type { QueryClient } from "@tanstack/react-query";
import { api, ApiError } from "@/lib/api";
import { currentUserQuery } from "./current-user";

/** Ends the session. The current user becomes `null` even if the session had already ended. */
export async function signOut(queryClient: QueryClient): Promise<void> {
    try {
        await api("/auth/sign-out", { method: "POST" });
    } catch (error) {
        // A 401 means the session was already gone, which is what signing out is for.
        if (!(error instanceof ApiError && error.status === 401)) {
            throw error;
        }
    }
    queryClient.setQueryData(currentUserQuery.queryKey, null);
}
