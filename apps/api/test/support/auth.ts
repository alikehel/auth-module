import type { NestExpressApplication } from "@nestjs/platform-express";
import request, { type Response } from "supertest";

export const ada = {
    email: "ada@example.com",
    name: "Ada Lovelace",
    password: "Analytical-Engine-1843",
};

/** Signs up and returns the response, failing the test if the API did not answer 201. */
export function signUp(app: NestExpressApplication, body: object = ada): Promise<Response> {
    return request(app.getHttpServer()).post("/api/auth/sign-up").send(body).expect(201);
}

/** The Set-Cookie header a response carried for the session cookie. */
export function setCookieHeader(response: Response): string {
    const headers = response.get("Set-Cookie") ?? [];
    const header = headers.find((value) => /^(__Host-)?sid=/.test(value));
    if (!header) {
        throw new Error(
            `The response set no session cookie. Set-Cookie: ${JSON.stringify(headers)}`,
        );
    }
    return header;
}

/** The `name=value` pair of the session cookie, to send back in a Cookie header. */
export function sessionCookie(response: Response): string {
    return setCookieHeader(response).split(";")[0]!;
}
