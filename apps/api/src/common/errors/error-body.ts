import { STATUS_CODES } from "node:http";
import { HttpException } from "@nestjs/common";
import { type ErrorBody, errorCodes } from "@auth-module/shared";
import { ValidationFailedException } from "./validation-failed.exception.js";

const INTERNAL_ERROR: ErrorBody = {
    statusCode: 500,
    error: "Internal Server Error",
    message: "Internal server error",
    errorCode: errorCodes.internalError,
};

/** Codes that say more than the name of their status. */
const ERROR_CODES: Record<number, string> = {
    429: errorCodes.rateLimited,
    500: errorCodes.internalError,
};

/** Turns anything that was thrown into the error body. What it does not recognise becomes a 500 with no detail. */
export function toErrorBody(thrown: unknown): ErrorBody {
    if (thrown instanceof HttpException) {
        const statusCode = thrown.getStatus();
        return {
            ...bodyFor(statusCode, messageOf(thrown)),
            ...(thrown.errorCode && { errorCode: thrown.errorCode }),
            ...(thrown instanceof ValidationFailedException && { issues: thrown.issues }),
        };
    }
    if (isClientErrorFromMiddleware(thrown)) {
        return bodyFor(thrown.statusCode, thrown.message);
    }
    return INTERNAL_ERROR;
}

function bodyFor(statusCode: number, message?: string): ErrorBody {
    const error = STATUS_CODES[statusCode] ?? "Error";
    return {
        statusCode,
        error,
        message: message ?? error,
        // "Payload Too Large" becomes "payload_too_large".
        errorCode: ERROR_CODES[statusCode] ?? error.toLowerCase().replaceAll(/[^a-z]+/g, "_"),
    };
}

function messageOf(exception: HttpException): string | undefined {
    const response = exception.getResponse();
    const message =
        typeof response === "string" ? response : (response as { message?: unknown }).message;
    if (Array.isArray(message)) {
        return message.join("; ");
    }
    return typeof message === "string" ? message : undefined;
}

/** An error an Express middleware raised about the request, such as a body over the size limit. */
function isClientErrorFromMiddleware(thrown: unknown): thrown is Error & { statusCode: number } {
    if (!(thrown instanceof Error) || !("statusCode" in thrown) || !("expose" in thrown)) {
        return false;
    }
    const { statusCode, expose } = thrown;
    return (
        expose === true && typeof statusCode === "number" && statusCode >= 400 && statusCode < 500
    );
}
