import type { NestExpressApplication } from "@nestjs/platform-express";
import request, { type Response } from "supertest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { createApp } from "../support/app.js";
import { ada, signUp } from "../support/auth.js";

const MINUTE = 60 * 1000;

describe("rate limits", () => {
    let app: NestExpressApplication;

    function signIn(email: string): Promise<Response> {
        return request(app.getHttpServer())
            .post("/api/auth/sign-in")
            .send({ email, password: "a wrong password" });
    }

    async function statusesOf(
        count: number,
        send: (index: number) => Promise<Response>,
    ): Promise<number[]> {
        const statuses: number[] = [];
        for (let index = 0; index < count; index++) {
            statuses.push((await send(index)).status);
        }
        return statuses;
    }

    beforeEach(async () => {
        app = await createApp();
    });

    afterEach(async () => {
        vi.useRealTimers();
        await app.close();
    });

    it("refuses the sixth sign-in attempt for one email within 15 minutes, and says how long to wait", async () => {
        expect(await statusesOf(5, () => signIn(ada.email))).toEqual([401, 401, 401, 401, 401]);

        const response = await signIn(ada.email);

        expect(response.status).toBe(429);
        expect(response.body).toEqual({
            statusCode: 429,
            error: "Too Many Requests",
            message: "Too many attempts. Try again later.",
            errorCode: "rate_limited",
        });
        expect(Number(response.get("Retry-After"))).toBeGreaterThan(14 * 60);
        expect(Number(response.get("Retry-After"))).toBeLessThanOrEqual(15 * 60);
    });

    it("refuses the right password too once the email is limited", async () => {
        await signUp(app);
        await statusesOf(5, () => signIn(ada.email));

        await request(app.getHttpServer())
            .post("/api/auth/sign-in")
            .send({ email: ada.email, password: ada.password })
            .expect(429);
    });

    it("counts one email however it is capitalised", async () => {
        const spellings = [
            "ada@example.com",
            "ADA@example.com",
            " Ada@Example.com ",
            "aDa@example.com",
            "ada@EXAMPLE.com",
        ];
        await statusesOf(5, (index) => signIn(spellings[index]!));

        expect((await signIn(ada.email)).status).toBe(429);
    });

    it("does not let a client reset its count with a forwarded address when no proxy is trusted", async () => {
        const statuses = await statusesOf(6, (index) =>
            request(app.getHttpServer())
                .post("/api/auth/sign-in")
                .set("X-Forwarded-For", `203.0.113.${index}`)
                .send({ email: ada.email, password: "a wrong password" }),
        );

        expect(statuses[5]).toBe(429);
    });

    it("keeps counting other emails after one is limited", async () => {
        await statusesOf(6, () => signIn(ada.email));

        expect((await signIn("grace@example.com")).status).toBe(401);
    });

    it("lets the email try again once the 15 minutes have passed", async () => {
        vi.useFakeTimers({ toFake: ["Date"] });
        await statusesOf(6, () => signIn(ada.email));

        vi.setSystemTime(Date.now() + 15 * MINUTE + 1000);

        expect((await signIn(ada.email)).status).toBe(401);
    });

    it("refuses the 31st sign-in attempt from one address within 15 minutes, whatever the emails", async () => {
        const statuses = await statusesOf(31, (index) => signIn(`user${index}@example.com`));

        expect(statuses.slice(0, 30)).toEqual(Array.from({ length: 30 }, () => 401));
        expect(statuses[30]).toBe(429);
    });

    it("refuses the 11th sign up from one address within 15 minutes", async () => {
        const statuses = await statusesOf(11, (index) =>
            request(app.getHttpServer())
                .post("/api/auth/sign-up")
                .send({ ...ada, email: `user${index}@example.com` }),
        );

        expect(statuses.slice(0, 10)).toEqual(Array.from({ length: 10 }, () => 201));
        expect(statuses[10]).toBe(429);
    });

    it("refuses the 101st request to any other route from one address within a minute", async () => {
        const statuses = await statusesOf(101, () =>
            request(app.getHttpServer()).get("/api/users/me"),
        );

        expect(statuses.slice(0, 100)).toEqual(Array.from({ length: 100 }, () => 401));
        expect(statuses[100]).toBe(429);
    });

    it("does not limit the health routes", async () => {
        const statuses = await statusesOf(105, () =>
            request(app.getHttpServer()).get("/health/live"),
        );

        expect(new Set(statuses)).toEqual(new Set([200]));
    });

    it("takes each limit from the environment", async () => {
        vi.stubEnv("RATE_LIMIT_SIGN_UP", "2");
        const server = app.getHttpServer();
        const signUpAs = (name: string) =>
            request(server)
                .post("/api/auth/sign-up")
                .send({ ...ada, email: `${name}@example.com` });

        await signUpAs("first").expect(201);
        await signUpAs("second").expect(201);
        await signUpAs("third").expect(429);

        vi.unstubAllEnvs();
    });
});
