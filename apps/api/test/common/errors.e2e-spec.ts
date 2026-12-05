import { Public } from "@nestjs/authentication";
import { Body, Controller, ForbiddenException, Get, Post } from "@nestjs/common";
import type { NestExpressApplication } from "@nestjs/platform-express";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vite-plus/test";
import { z } from "zod";
import { createApp } from "../support/app.js";

const SECRET = "mongodb://admin:hunter2@db.internal";

const widgetSchema = z.object({
    name: z.string().min(3, "Use at least 3 characters"),
    size: z.object({ width: z.number("Enter a number") }),
});

/** Routes that exist only here, to make the API fail in each way. */
@Public()
@Controller("failures")
class FailuresController {
    @Get("unexpected")
    unexpected() {
        throw new Error(`could not connect to ${SECRET}`);
    }

    @Get("without-a-code")
    withoutACode() {
        throw new ForbiddenException();
    }

    @Get("with-a-code")
    withACode() {
        throw new ForbiddenException("This account is suspended", {
            errorCode: "account_suspended",
        });
    }

    @Post("widgets")
    createWidget(@Body({ schema: widgetSchema }) widget: z.output<typeof widgetSchema>) {
        return widget;
    }
}

describe("error body", () => {
    let app: NestExpressApplication;

    beforeEach(async () => {
        app = await createApp({ controllers: [FailuresController] });
    });

    afterEach(async () => {
        await app.close();
    });

    it("answers an unknown route with not_found", async () => {
        const response = await request(app.getHttpServer()).get("/api/nowhere").expect(404);

        expect(response.body).toEqual({
            statusCode: 404,
            error: "Not Found",
            message: "Cannot GET /api/nowhere",
            errorCode: "not_found",
        });
    });

    it("answers an unexpected error with internal_error and none of its detail", async () => {
        const response = await request(app.getHttpServer())
            .get("/api/failures/unexpected")
            .expect(500);

        expect(response.body).toEqual({
            statusCode: 500,
            error: "Internal Server Error",
            message: "Internal server error",
            errorCode: "internal_error",
        });
        expect(response.text).not.toContain("hunter2");
    });

    it("gives an error thrown without a code the code of its status", async () => {
        const response = await request(app.getHttpServer())
            .get("/api/failures/without-a-code")
            .expect(403);

        expect(response.body).toEqual({
            statusCode: 403,
            error: "Forbidden",
            message: "Forbidden",
            errorCode: "forbidden",
        });
    });

    it("keeps the code and the message an error was thrown with", async () => {
        const response = await request(app.getHttpServer())
            .get("/api/failures/with-a-code")
            .expect(403);

        expect(response.body).toEqual({
            statusCode: 403,
            error: "Forbidden",
            message: "This account is suspended",
            errorCode: "account_suspended",
        });
    });

    it("answers an invalid body with validation_failed and one issue per broken rule", async () => {
        const response = await request(app.getHttpServer())
            .post("/api/failures/widgets")
            .send({ name: "ab", size: { width: "wide" } })
            .expect(400);

        expect(response.body).toEqual({
            statusCode: 400,
            error: "Bad Request",
            message: "Validation failed",
            errorCode: "validation_failed",
            issues: [
                { path: "name", message: "Use at least 3 characters" },
                { path: "size.width", message: "Enter a number" },
            ],
        });
    });

    it("answers a body that is not JSON with bad_request", async () => {
        const response = await request(app.getHttpServer())
            .post("/api/failures/widgets")
            .set("Content-Type", "application/json")
            .send('{"name": ')
            .expect(400);

        expect(response.body).toMatchObject({
            statusCode: 400,
            error: "Bad Request",
            errorCode: "bad_request",
        });
    });

    it("answers a body over 10 kB with payload_too_large", async () => {
        const response = await request(app.getHttpServer())
            .post("/api/failures/widgets")
            .send({ name: "a".repeat(11 * 1024) })
            .expect(413);

        expect(response.body).toMatchObject({
            statusCode: 413,
            error: "Payload Too Large",
            errorCode: "payload_too_large",
        });
    });
});
