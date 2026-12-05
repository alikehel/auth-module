import type { NestExpressApplication } from "@nestjs/platform-express";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vite-plus/test";
import { createApp } from "../support/app.js";
import { ada, sessionCookie, signUp } from "../support/auth.js";

const forbidden = { statusCode: 403, error: "Forbidden", errorCode: "forbidden" };

describe("requests from another site", () => {
    let app: NestExpressApplication;

    beforeEach(async () => {
        app = await createApp();
    });

    afterEach(async () => {
        await app.close();
    });

    it("refuses a sign up that a browser sends from another site, and creates no user", async () => {
        const response = await request(app.getHttpServer())
            .post("/api/auth/sign-up")
            .set("Sec-Fetch-Site", "cross-site")
            .send(ada)
            .expect(403);

        expect(response.body).toMatchObject(forbidden);
        await signUp(app);
    });

    it("refuses a sign in from another origin when the browser sends only Origin", async () => {
        await signUp(app);

        const response = await request(app.getHttpServer())
            .post("/api/auth/sign-in")
            .set("Host", "app.example.com")
            .set("Origin", "https://evil.example.net")
            .send({ email: ada.email, password: ada.password })
            .expect(403);

        expect(response.body).toMatchObject(forbidden);
        expect(response.get("Set-Cookie")).toBeUndefined();
    });

    it("refuses a sign out from another site, and the session stays", async () => {
        const cookie = sessionCookie(await signUp(app));

        await request(app.getHttpServer())
            .post("/api/auth/sign-out")
            .set("Cookie", cookie)
            .set("Sec-Fetch-Site", "cross-site")
            .expect(403);

        await request(app.getHttpServer()).get("/api/users/me").set("Cookie", cookie).expect(200);
    });

    it("lets the app's own pages through", async () => {
        await request(app.getHttpServer())
            .post("/api/auth/sign-up")
            .set("Sec-Fetch-Site", "same-origin")
            .send(ada)
            .expect(201);

        await request(app.getHttpServer())
            .post("/api/auth/sign-in")
            .set("Host", "app.example.com")
            .set("Origin", "https://app.example.com")
            .send({ email: ada.email, password: ada.password })
            .expect(200);
    });

    it("lets a read from another site through, because a read changes nothing", async () => {
        const cookie = sessionCookie(await signUp(app));

        await request(app.getHttpServer())
            .get("/api/users/me")
            .set("Cookie", cookie)
            .set("Sec-Fetch-Site", "cross-site")
            .expect(200);
    });
});

describe("security headers", () => {
    let app: NestExpressApplication;

    beforeEach(async () => {
        app = await createApp();
    });

    afterEach(async () => {
        await app.close();
    });

    it.each(["/api/users/me", "/api/nowhere", "/health/live"])("are set on %s", async (path) => {
        const response = await request(app.getHttpServer()).get(path);

        expect(response.headers).toMatchObject({
            "x-content-type-options": "nosniff",
            "x-frame-options": "SAMEORIGIN",
            "referrer-policy": "no-referrer",
            "content-security-policy": expect.stringContaining("default-src 'self'"),
            "strict-transport-security": expect.stringContaining("max-age="),
        });
        expect(response.headers).not.toHaveProperty("x-powered-by");
    });
});
