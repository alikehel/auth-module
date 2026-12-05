import type { NestExpressApplication } from "@nestjs/platform-express";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vite-plus/test";
import { createApp, mongoConnection } from "../../support/app.js";

describe("health routes", () => {
    let app: NestExpressApplication;

    beforeEach(async () => {
        app = await createApp();
    });

    afterEach(async () => {
        await app.close();
    });

    it("says the process is alive", async () => {
        const response = await request(app.getHttpServer()).get("/health/live").expect(200);

        expect(response.body).toMatchObject({ status: "ok" });
    });

    it("says the API is ready when MongoDB answers", async () => {
        const response = await request(app.getHttpServer()).get("/health/ready").expect(200);

        expect(response.body).toMatchObject({ status: "ok", info: { mongodb: { status: "up" } } });
    });

    it("says the API is not ready when MongoDB does not answer, and keeps the health report as the body", async () => {
        await mongoConnection(app).close();

        const response = await request(app.getHttpServer()).get("/health/ready").expect(503);

        expect(response.body).toMatchObject({
            status: "error",
            error: { mongodb: { status: "down" } },
        });
    });

    it("still says the process is alive when MongoDB does not answer", async () => {
        await mongoConnection(app).close();

        await request(app.getHttpServer()).get("/health/live").expect(200);
    });

    it("is not served under /api", async () => {
        await request(app.getHttpServer()).get("/api/health/live").expect(404);
    });
});
