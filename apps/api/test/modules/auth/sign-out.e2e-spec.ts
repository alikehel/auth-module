import type { NestExpressApplication } from "@nestjs/platform-express";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vite-plus/test";
import { createApp } from "../../support/app.js";
import { sessionCookie, signUp } from "../../support/auth.js";

describe("POST /api/auth/sign-out", () => {
    let app: NestExpressApplication;

    beforeEach(async () => {
        app = await createApp();
    });

    afterEach(async () => {
        await app.close();
    });

    it("answers 204 and clears the cookie", async () => {
        const cookie = sessionCookie(await signUp(app));

        const response = await request(app.getHttpServer())
            .post("/api/auth/sign-out")
            .set("Cookie", cookie)
            .expect(204);

        expect(response.text).toBe("");
        expect(response.get("Set-Cookie")?.join()).toMatch(/__Host-sid=;.*Max-Age=0/);
    });

    it("ends the session on the server, so a copy of the cookie stops working", async () => {
        const cookie = sessionCookie(await signUp(app));
        await request(app.getHttpServer())
            .post("/api/auth/sign-out")
            .set("Cookie", cookie)
            .expect(204);

        const response = await request(app.getHttpServer())
            .get("/api/users/me")
            .set("Cookie", cookie)
            .expect(401);

        expect(response.body.errorCode).toBe("missing_credentials");
    });

    it("answers 401 missing_credentials the second time", async () => {
        const cookie = sessionCookie(await signUp(app));
        await request(app.getHttpServer())
            .post("/api/auth/sign-out")
            .set("Cookie", cookie)
            .expect(204);

        const response = await request(app.getHttpServer())
            .post("/api/auth/sign-out")
            .set("Cookie", cookie)
            .expect(401);

        expect(response.body).toEqual({
            statusCode: 401,
            error: "Unauthorized",
            message: "Unauthorized",
            errorCode: "missing_credentials",
        });
    });

    it("answers 401 missing_credentials without a cookie", async () => {
        const response = await request(app.getHttpServer()).post("/api/auth/sign-out").expect(401);

        expect(response.body.errorCode).toBe("missing_credentials");
    });

    it("leaves the user's session in another browser alone", async () => {
        const first = sessionCookie(await signUp(app));
        const second = sessionCookie(
            await request(app.getHttpServer())
                .post("/api/auth/sign-in")
                .send({ email: "ada@example.com", password: "Analytical-Engine-1843" }),
        );

        await request(app.getHttpServer())
            .post("/api/auth/sign-out")
            .set("Cookie", first)
            .expect(204);

        await request(app.getHttpServer()).get("/api/users/me").set("Cookie", second).expect(200);
    });
});
