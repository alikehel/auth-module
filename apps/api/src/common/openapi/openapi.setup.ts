import type { NestExpressApplication } from "@nestjs/platform-express";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { SESSION_COOKIE_AUTH } from "./openapi.decorators.js";

/** Serves the interactive docs at `/api/docs` and the OpenAPI document at `/api/docs-json`. */
export function configureDocs(app: NestExpressApplication, sessionCookie: string): void {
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
