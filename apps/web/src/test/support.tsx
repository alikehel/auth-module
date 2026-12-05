import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import type { ReactElement } from "react";
import { vi } from "vite-plus/test";

/** Renders a component the way the app does, with its own empty cache. */
export function renderWithClient(ui: ReactElement) {
    const queryClient = new QueryClient();
    render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>);
    return { queryClient };
}

interface Answer {
    status: number;
    body?: unknown;
    headers?: Record<string, string>;
}

/**
 * Replaces the network at the HTTP boundary: the component, the form library and the API client all
 * run for real, and only `fetch` is answered by the test.
 */
export function answerWith(answer: Answer | Promise<Answer> | Error) {
    const fetchMock = vi.fn(async (_url: string, _init?: RequestInit) => {
        if (answer instanceof Error) {
            throw answer;
        }
        const { status, body, headers } = await answer;
        return new Response(body === undefined ? null : JSON.stringify(body), {
            status,
            headers: { "Content-Type": "application/json", ...headers },
        });
    });
    vi.stubGlobal("fetch", fetchMock);
    return fetchMock;
}

/** The method, path and JSON body of the one request the component made. */
export function onlyRequest(fetchMock: ReturnType<typeof answerWith>) {
    if (fetchMock.mock.calls.length !== 1) {
        throw new Error(`Expected one request, saw ${fetchMock.mock.calls.length}`);
    }
    const [url, init] = fetchMock.mock.calls[0];
    return { url, method: init?.method, body: JSON.parse(init?.body as string) as unknown };
}

export const ada = {
    id: "665f1c2e9b1e8a0012345678",
    email: "ada@example.com",
    name: "Ada Lovelace",
    createdAt: "2026-12-05T10:00:00.000Z",
};
