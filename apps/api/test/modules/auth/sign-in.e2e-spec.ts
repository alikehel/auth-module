import type { NestExpressApplication } from "@nestjs/platform-express";
import request, { type Response } from "supertest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { createApp } from "../../support/app.js";
import { ada, sessionCookie, setCookieHeader, signUp } from "../../support/auth.js";

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const invalidCredentials = {
    statusCode: 401,
    error: "Unauthorized",
    message: "Invalid email or password",
    errorCode: "invalid_credentials",
};

describe("POST /api/auth/sign-in", () => {
    let app: NestExpressApplication;

    function signIn(body: object): Promise<Response> {
        return request(app.getHttpServer()).post("/api/auth/sign-in").send(body);
    }

    function me(cookie: string): Promise<Response> {
        return request(app.getHttpServer()).get("/api/users/me").set("Cookie", cookie);
    }

    beforeEach(async () => {
        app = await createApp();
    });

    afterEach(async () => {
        vi.useRealTimers();
        await app.close();
    });

    it("answers 200 with the user and a session cookie", async () => {
        const signedUp = await signUp(app);

        const response = await signIn({ email: ada.email, password: ada.password });

        expect(response.status).toBe(200);
        expect(response.body).toEqual(signedUp.body);
        expect(setCookieHeader(response)).toMatch(/^__Host-sid=.+; .*HttpOnly/);
        expect((await me(sessionCookie(response))).status).toBe(200);
    });

    it("finds the user whatever capitals and spaces surround the email", async () => {
        await signUp(app);

        const response = await signIn({ email: "  ADA@Example.com ", password: ada.password });

        expect(response.status).toBe(200);
    });

    it("answers a wrong password and an unknown email with the same 401 invalid_credentials", async () => {
        await signUp(app);

        const wrongPassword = await signIn({
            email: ada.email,
            password: "Analytical-Engine-1844",
        });
        const unknownEmail = await signIn({ email: "grace@example.com", password: ada.password });

        expect(wrongPassword.status).toBe(401);
        expect(wrongPassword.body).toEqual(invalidCredentials);
        expect(unknownEmail.status).toBe(401);
        expect(unknownEmail.body).toEqual(invalidCredentials);
        expect(wrongPassword.get("Set-Cookie")).toBeUndefined();
    });

    it("does not judge the password by the sign-up rules", async () => {
        await signUp(app);

        const response = await signIn({ email: ada.email, password: "short" });

        expect(response.body).toEqual(invalidCredentials);
    });

    it("answers 400 validation_failed when the email or the password is missing", async () => {
        const response = await signIn({ email: "not-an-email" });

        expect(response.status).toBe(400);
        expect(response.body.errorCode).toBe("validation_failed");
        expect(response.body.issues.map((issue: { path: string }) => issue.path)).toEqual([
            "email",
            "password",
        ]);
    });

    it("replaces the session the browser had, and leaves sessions in other browsers alone", async () => {
        const otherBrowser = sessionCookie(await signUp(app));
        const first = sessionCookie(await signIn({ email: ada.email, password: ada.password }));

        const again = await request(app.getHttpServer())
            .post("/api/auth/sign-in")
            .set("Cookie", first)
            .send({ email: ada.email, password: ada.password });
        const second = sessionCookie(again);

        expect(second).not.toBe(first);
        expect((await me(first)).status).toBe(401);
        expect((await me(second)).status).toBe(200);
        expect((await me(otherBrowser)).status).toBe(200);
    });

    it("keeps a session alive for 7 days when it is used every day, and no longer", async () => {
        vi.useFakeTimers({ toFake: ["Date"] });
        const cookie = sessionCookie(await signUp(app));

        for (let day = 1; day <= 6; day++) {
            vi.setSystemTime(Date.now() + DAY - MINUTE);
            expect((await me(cookie)).status, `day ${day}`).toBe(200);
        }
        vi.setSystemTime(Date.now() + DAY);

        expect((await me(cookie)).status).toBe(401);
    });

    it("ends a session after a day without a request", async () => {
        vi.useFakeTimers({ toFake: ["Date"] });
        const cookie = sessionCookie(await signUp(app));

        vi.setSystemTime(Date.now() + DAY - MINUTE);
        expect((await me(cookie)).status).toBe(200);
        vi.setSystemTime(Date.now() + DAY + MINUTE);

        expect((await me(cookie)).status).toBe(401);
    });

    it("answers 401, not 500, for a password too long to hash", async () => {
        await signUp(app);

        const response = await request(app.getHttpServer())
            .post("/api/auth/sign-in")
            .send({ email: ada.email, password: `${"\uFDFA".repeat(125)}a1!` })
            .expect(401);

        expect(response.body.errorCode).toBe("invalid_credentials");
    });
});
