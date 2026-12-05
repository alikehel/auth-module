import type { SignUpInput, User } from "@auth-module/shared";
import type { QueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { currentUserQuery } from "./current-user";

/** Creates the account. Signing up also signs in, so the new user becomes the current user. */
export async function signUp(queryClient: QueryClient, input: SignUpInput): Promise<User> {
    const user = await api<User>("/auth/sign-up", { method: "POST", body: input });
    queryClient.setQueryData(currentUserQuery.queryKey, user);
    return user;
}
