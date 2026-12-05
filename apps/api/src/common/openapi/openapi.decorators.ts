import { errorBodySchema, userSchema } from "@auth-module/shared";
import { applyDecorators } from "@nestjs/common";
import { ApiResponse } from "@nestjs/swagger";
import { z } from "zod";

/** The name the document gives the session cookie as a way to authenticate. */
export const SESSION_COOKIE_AUTH = "session";

/**
 * Request bodies need nothing here: the document builder reads the same shared schema the
 * validation pipe uses, from `@Body({ schema })`. Responses are described from the shared
 * schemas too, so the docs cannot drift from the code.
 */
export const userDoc = z.toJSONSchema(userSchema, { target: "openapi-3.0" }) as Record<string, any>;

const errorDoc = z.toJSONSchema(errorBodySchema, { target: "openapi-3.0" }) as Record<string, any>;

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
