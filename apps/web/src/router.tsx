import type { QueryClient } from "@tanstack/react-query";
import { createRouter as createTanStackRouter } from "@tanstack/react-router";
import { PageError, PageNotFound, PagePending } from "@/components/page/page-state";
import { routeTree } from "./routeTree.gen";

/** What every route guard can reach. */
export interface RouterContext {
    queryClient: QueryClient;
}

export function getRouter(queryClient: QueryClient) {
    return createTanStackRouter({
        routeTree,
        context: { queryClient },
        scrollRestoration: true,
        defaultPreload: "intent",
        defaultPreloadStaleTime: 0,
        defaultPendingComponent: PagePending,
        defaultErrorComponent: PageError,
        defaultNotFoundComponent: PageNotFound,
    });
}

declare module "@tanstack/react-router" {
    interface Register {
        router: ReturnType<typeof getRouter>;
    }
}
