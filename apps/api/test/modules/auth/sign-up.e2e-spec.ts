import type { NestExpressApplication } from "@nestjs/platform-express";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vite-plus/test";
import { createApp, mongoConnection } from "../../support/app.js";
import { ada, sessionCookie, setCookieHeader, signUp } from "../../support/auth.js";

describe("POST /api/auth/sign-up", () => {
    let app: NestExpressApplication;

    beforeEach(async () => {
        app = await createApp();
    });

    afterEach(async () => {
        await app.close();
    });

    it("creates the user and answers 201 with the user and nothing else", async () => {
        const response = await signUp(app);

        expect(response.body).toEqual({
            id: expect.stringMatching(/^[0-9a-f]{24}$/),
            email: "ada@example.com",
            name: "Ada Lovelace",
            createdAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/),
        });
    });

    it("stores the email trimmed and lowercased, and the name trimmed", async () => {
        const response = await signUp(app, {
            ...ada,
            email: "  Ada@Example.COM ",
            name: "  Ada Lovelace  ",
        });

        expect(response.body).toMatchObject({ email: "ada@example.com", name: "Ada Lovelace" });
    });

    it("ignores fields it does not know", async () => {
        const response = await signUp(app, {
            ...ada,
            role: "admin",
            id: "000000000000000000000001",
        });

        expect(response.body).not.toHaveProperty("role");
        expect(response.body.id).not.toBe("000000000000000000000001");
    });

    it("signs the user in with a session cookie that scripts cannot read and that lasts 7 days", async () => {
        const response = await signUp(app);

        const [pair, ...attributes] = setCookieHeader(response).split("; ");
        expect(pair).toMatch(/^__Host-sid=.+/);
        expect(attributes.toSorted()).toEqual([
            "HttpOnly",
            "Max-Age=604800",
            "Path=/",
            "SameSite=Lax",
            "Secure",
        ]);
    });

    it("answers GET /api/users/me with the user for that cookie", async () => {
        const signedUp = await signUp(app);

        const me = await request(app.getHttpServer())
            .get("/api/users/me")
            .set("Cookie", sessionCookie(signedUp))
            .expect(200);

        expect(me.body).toEqual(signedUp.body);
    });

    it("answers GET /api/users/me with missing_credentials when there is no session", async () => {
        const response = await request(app.getHttpServer()).get("/api/users/me").expect(401);

        expect(response.body).toEqual({
            statusCode: 401,
            error: "Unauthorized",
            message: "Unauthorized",
            errorCode: "missing_credentials",
        });
    });

    it("answers GET /api/users/me with missing_credentials for a cookie it never issued", async () => {
        const response = await request(app.getHttpServer())
            .get("/api/users/me")
            .set("Cookie", "__Host-sid=not-a-session")
            .expect(401);

        expect(response.body.errorCode).toBe("missing_credentials");
    });

    it("answers 409 email_taken when the email has an account, whatever its capitals", async () => {
        await signUp(app);

        const response = await request(app.getHttpServer())
            .post("/api/auth/sign-up")
            .send({ ...ada, email: "ADA@example.com", name: "Someone Else" })
            .expect(409);

        expect(response.body).toEqual({
            statusCode: 409,
            error: "Conflict",
            message: "This email already has an account",
            errorCode: "email_taken",
        });
        expect(response.get("Set-Cookie")).toBeUndefined();
    });

    it("lets exactly one of two simultaneous sign-ups for one email through", async () => {
        const attempts = await Promise.all(
            Array.from({ length: 5 }, () =>
                request(app.getHttpServer()).post("/api/auth/sign-up").send(ada),
            ),
        );

        expect(attempts.map((response) => response.status).toSorted((a, b) => a - b)).toEqual([
            201, 409, 409, 409, 409,
        ]);
    });

    it("answers 400 validation_failed with an issue for every missing field", async () => {
        const response = await request(app.getHttpServer())
            .post("/api/auth/sign-up")
            .send({})
            .expect(400);

        expect(response.body).toMatchObject({ statusCode: 400, errorCode: "validation_failed" });
        expect(
            response.body.issues.map((issue: { path: string }) => issue.path).toSorted(),
        ).toEqual(["email", "name", "password"]);
    });

    it("answers 400 validation_failed with one issue for every broken password rule", async () => {
        const response = await request(app.getHttpServer())
            .post("/api/auth/sign-up")
            .send({ ...ada, password: "       " })
            .expect(400);

        expect(response.body.issues).toEqual([
            { path: "password", message: "Use at least 8 characters" },
            { path: "password", message: "Add at least one letter" },
            { path: "password", message: "Add at least one number" },
            { path: "password", message: "Add at least one special character" },
        ]);
    });

    it("creates no user and no session when the body is invalid", async () => {
        await request(app.getHttpServer())
            .post("/api/auth/sign-up")
            .send({ ...ada, name: "Al" })
            .expect(400);

        await signUp(app);
    });

    it("stores neither the password nor the cookie's token", async () => {
        const response = await signUp(app);
        const token = sessionCookie(response).split("=")[1]!;

        const connection = mongoConnection(app);
        const users = await connection.collection("users").find().toArray();
        const sessions = await connection.collection("sessions").find().toArray();
        const stored = JSON.stringify({ users, sessions });

        expect(users).toHaveLength(1);
        expect(sessions).toHaveLength(1);
        expect(stored).not.toContain(ada.password);
        expect(stored).not.toContain(token);
        expect(users[0]!.passwordHash).toMatch(/^\$scrypt\$/);
    });

    it("answers 400, not 500, for a password that is short to read and too long to hash", async () => {
        // 128 characters, which the schema allows, but each of these becomes 18 once the hasher
        // normalises it, and the hasher refuses more than 4 kB.
        const password = `${"\uFDFA".repeat(125)}a1!`;

        const response = await request(app.getHttpServer())
            .post("/api/auth/sign-up")
            .send({ ...ada, password })
            .expect(400);

        expect(response.body).toMatchObject({
            errorCode: "validation_failed",
            issues: [{ path: "password", message: "Use a shorter password" }],
        });
    });
});
