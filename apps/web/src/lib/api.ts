export interface Issue {
    path: string;
    message: string;
}

/** An error answer from the API, or a request that never reached it (`status` 0). */
export class ApiError extends Error {
    constructor(
        readonly status: number,
        /** The API's `errorCode`: what the app branches on. */
        readonly code: string,
        message: string,
        readonly issues: Issue[] = [],
        /** Seconds to wait before trying again, from the `Retry-After` header. */
        readonly retryAfter?: number,
    ) {
        super(message);
        this.name = "ApiError";
    }
}

interface RequestOptions {
    method?: "GET" | "POST";
    body?: unknown;
}

/**
 * Calls the API, which is served under `/api` on the page's own origin, so the browser sends the session
 * cookie by itself and no token is ever handled in JavaScript.
 */
export async function api<T = void>(
    path: string,
    { method = "GET", body }: RequestOptions = {},
): Promise<T> {
    let response: Response;
    try {
        response = await fetch(`/api${path}`, {
            method,
            headers: body === undefined ? undefined : { "Content-Type": "application/json" },
            body: body === undefined ? undefined : JSON.stringify(body),
        });
    } catch {
        throw new ApiError(
            0,
            "network_error",
            "Could not reach the server. Check your connection and try again.",
        );
    }

    if (response.ok) {
        return (response.status === 204 ? undefined : await response.json()) as T;
    }

    // A proxy can answer with a page that is not JSON, so nothing about the body is assumed.
    const error = ((await response.json().catch(() => null)) ?? {}) as Record<string, unknown>;
    const retryAfter = Number(response.headers.get("Retry-After"));
    throw new ApiError(
        response.status,
        typeof error.errorCode === "string" ? error.errorCode : "unknown_error",
        typeof error.message === "string" ? error.message : "Something went wrong. Try again.",
        Array.isArray(error.issues) ? (error.issues as Issue[]) : [],
        Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : undefined,
    );
}
