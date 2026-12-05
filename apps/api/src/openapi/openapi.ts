import { userSchema } from "@auth-module/shared";
import { applyDecorators } from "@nestjs/common";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { ApiResponse, DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { z } from "zod";

/** The name the document gives the session cookie as a way to authenticate. */
export const SESSION_COOKIE_AUTH = "session";

/**
 * Request bodies need nothing here: the document builder reads the same shared schema the
 * validation pipe uses, from `@Body({ schema })`. Responses are described from the shared
 * schemas too, so the docs cannot drift from the code.
 */
export const userDoc = z.toJSONSchema(userSchema, { target: "openapi-3.0" }) as Record<string, any>;

const errorDoc = {
    type: "object",
    required: ["statusCode", "error", "message", "errorCode"],
    properties: {
        statusCode: { type: "integer", example: 400 },
        error: { type: "string", example: "Bad Request" },
        message: { type: "string", example: "Validation failed" },
        errorCode: {
            type: "string",
            description: "Stable and machine-readable: branch on this, not on the message.",
            example: "validation_failed",
        },
        issues: {
            type: "array",
            description: "Only with `validation_failed`: one entry per broken rule.",
            items: {
                type: "object",
                required: ["path", "message"],
                properties: {
                    path: { type: "string", example: "password" },
                    message: { type: "string", example: "Add at least one number" },
                },
            },
        },
    },
};

/** Documents one error answer. Every error has the same body. */
export function ApiError(status: number, description: string) {
    return ApiResponse({ status, description, schema: errorDoc });
}

/** The two refusals any write can get before its handler runs. */
export function ApiWriteRefusals() {
    return applyDecorators(
        ApiError(403, "`forbidden`: the request came from another site."),
        ApiRateLimited(),
    );
}

export function ApiRateLimited() {
    return ApiError(
        429,
        "`rate_limited`: too many requests. `Retry-After` says how many seconds to wait.",
    );
}

/** Serves the interactive docs at `/api/docs` and the OpenAPI document at `/api/docs-json`. */
export function setUpDocs(app: NestExpressApplication, sessionCookie: string): void {
    const config = new DocumentBuilder()
        .setTitle("Auth Module API")
        .setDescription(
            "Sign up, sign in and sign out with a server-side session. The session travels in an " +
                "HttpOnly cookie, so after signing in here the protected routes work in this page too.",
        )
        .setVersion("1.0")
        .addCookieAuth(sessionCookie, { type: "apiKey", in: "cookie" }, SESSION_COOKIE_AUTH)
        .build();
    SwaggerModule.setup("api/docs", app, () => SwaggerModule.createDocument(app, config));
}
