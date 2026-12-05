import type { SignInInput, User } from "@auth-module/shared";
import type { QueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { currentUserQuery } from "./current-user";

/** Checks the email and password, then stores the user as the current user. */
export async function signIn(queryClient: QueryClient, input: SignInInput): Promise<User> {
    const user = await api<User>("/auth/sign-in", { method: "POST", body: input });
    queryClient.setQueryData(currentUserQuery.queryKey, user);
    return user;
}
