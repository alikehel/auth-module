import { Public } from "@nestjs/authentication";
import { Controller, Get } from "@nestjs/common";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { initLogger } from "evlog";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { loggerConfig } from "../../src/common/logging/logging.config.js";
import { createApp } from "../support/app.js";
import { ada, sessionCookie, signUp } from "../support/auth.js";

type LogEvent = Record<string, any>;

const SECRET = "mongodb://admin:hunter2@db.internal";

@Public()
@Controller("failures")
class FailuresController {
    @Get("unexpected")
    unexpected() {
        throw new Error(`could not connect to ${SECRET}`);
    }
}

describe("request logging", () => {
    let app: NestExpressApplication;
    let events: LogEvent[];

    /** The events written so far, once there are `count` of them: an event is written after its response ends. */
    async function logged(count: number): Promise<LogEvent[]> {
        await vi.waitFor(() => expect(events.length).toBeGreaterThanOrEqual(count));
        return events;
    }

    beforeEach(async () => {
        app = await createApp();
        events = [];
        // A drain is where the logger ships each finished event, so it sees exactly what is written.
        initLogger({ ...loggerConfig("test"), drain: ({ event }) => void events.push(event) });
    });

    afterEach(async () => {
        await app.close();
        initLogger(loggerConfig("test"));
    });

    it("writes one event per request, with a request id the response also carries", async () => {
        const response = await request(app.getHttpServer()).get("/api/users/me").expect(401);

        expect(await logged(1)).toHaveLength(1);
        expect(events[0]).toMatchObject({
            service: "auth-module-api",
            method: "GET",
            path: "/api/users/me",
            status: 401,
            errorCode: "missing_credentials",
        });
        expect(events[0]!.duration).toBeDefined();
        expect(events[0]!.requestId).toMatch(/^[\w-]{36}$/);
        expect(response.get("X-Request-Id")).toBe(events[0]!.requestId);
    });

    it("keeps a well-formed request id from the caller and replaces any other", async () => {
        const server = app.getHttpServer();

        const kept = await request(server).get("/api/users/me").set("X-Request-Id", "edge-7f3a.01");
        const replaced = await request(server)
            .get("/api/users/me")
            .set("X-Request-Id", 'x"} {"injected":"line');

        await logged(2);
        expect(kept.get("X-Request-Id")).toBe("edge-7f3a.01");
        expect(events[0]!.requestId).toBe("edge-7f3a.01");
        expect(replaced.get("X-Request-Id")).toMatch(/^[\w-]{36}$/);
        expect(events[1]!.requestId).toBe(replaced.get("X-Request-Id"));
    });

    it("says who made a signed-in request", async () => {
        const signedUp = await signUp(app);

        await request(app.getHttpServer())
            .get("/api/users/me")
            .set("Cookie", sessionCookie(signedUp))
            .expect(200);

        expect((await logged(2)).at(-1)).toMatchObject({
            status: 200,
            user: { id: signedUp.body.id },
        });
    });

    it("records how each sign up, sign in and sign out went", async () => {
        const server = app.getHttpServer();
        const signedUp = await signUp(app);
        await request(server).post("/api/auth/sign-up").send(ada).expect(409);
        await request(server)
            .post("/api/auth/sign-in")
            .send({ email: ada.email, password: "wrong-password-1" })
            .expect(401);
        const signedIn = await request(server)
            .post("/api/auth/sign-in")
            .send({ email: ada.email, password: ada.password })
            .expect(200);
        await request(server)
            .post("/api/auth/sign-out")
            .set("Cookie", sessionCookie(signedIn))
            .expect(204);

        const user = { id: signedUp.body.id };
        expect(await logged(5)).toMatchObject([
            { status: 201, auth: { action: "sign_up", outcome: "success" }, user },
            {
                status: 409,
                auth: { action: "sign_up", outcome: "failure" },
                errorCode: "email_taken",
            },
            {
                status: 401,
                auth: { action: "sign_in", outcome: "failure" },
                errorCode: "invalid_credentials",
            },
            { status: 200, auth: { action: "sign_in", outcome: "success" }, user },
            { status: 204, auth: { action: "sign_out", outcome: "success" }, user },
        ]);
    });

    it("never writes a password, an email, a session token or a cookie", async () => {
        const server = app.getHttpServer();
        const signedUp = await signUp(app);
        const cookie = sessionCookie(signedUp);
        await request(server).get("/api/users/me").set("Cookie", cookie).expect(200);
        await request(server)
            .post("/api/auth/sign-in")
            .send({ email: ada.email, password: "wrong-password-1" })
            .expect(401);

        const written = JSON.stringify(await logged(3));
        expect(events).toHaveLength(3);
        expect(written).not.toContain(ada.password);
        expect(written).not.toContain(ada.email);
        expect(written).not.toContain("wrong-password-1");
        expect(written).not.toContain(cookie.split("=")[1]);
        expect(written).not.toMatch(/sid=/);
    });

    it("logs a request refused for coming from another site", async () => {
        await request(app.getHttpServer())
            .post("/api/auth/sign-in")
            .set("Origin", "https://evil.example")
            .send({ email: ada.email, password: ada.password })
            .expect(403);

        const response = await request(app.getHttpServer())
            .post("/api/auth/sign-out")
            .set("Sec-Fetch-Site", "cross-site")
            .expect(403);

        expect(await logged(2)).toMatchObject([
            { method: "POST", path: "/api/auth/sign-in", status: 403, errorCode: "forbidden" },
            { path: "/api/auth/sign-out", status: 403, requestId: response.get("X-Request-Id") },
        ]);
    });

    it("logs an unexpected failure with its cause, which the client never sees", async () => {
        await app.close();
        app = await createApp({ controllers: [FailuresController] });
        initLogger({ ...loggerConfig("test"), drain: ({ event }) => void events.push(event) });

        const response = await request(app.getHttpServer())
            .get("/api/failures/unexpected")
            .expect(500);

        expect(response.text).not.toContain("hunter2");
        expect(await logged(1)).toMatchObject([
            { status: 500, level: "error", errorCode: "internal_error" },
        ]);
        expect(JSON.stringify(events[0]!.error)).toContain(SECRET);
    });

    it("stays quiet about health probes", async () => {
        await request(app.getHttpServer()).get("/health/live").expect(200);
        await request(app.getHttpServer()).get("/health/ready").expect(200);
        await request(app.getHttpServer()).get("/api/users/me").expect(401);

        expect(await logged(1)).toMatchObject([{ path: "/api/users/me" }]);
    });
});
