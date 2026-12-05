import { ApiError } from "./api";

export interface FormFailure {
    /** For the alert above the form: a failure that belongs to no field. */
    message?: string;
    /** Messages by field name, shown under the field. */
    fields: Record<string, string[]>;
}

export const NO_FAILURE: FormFailure = { fields: {} };

/** Turns what the API answered into what the form shows. It branches on the error code, never on wording. */
export function toFormFailure(error: unknown): FormFailure {
    if (!(error instanceof ApiError)) {
        return { message: "Something went wrong. Try again.", fields: {} };
    }
    switch (error.code) {
        case "email_taken":
            return { fields: { email: ["This email already has an account. Sign in instead."] } };
        case "validation_failed": {
            const fields: Record<string, string[]> = {};
            for (const issue of error.issues) {
                (fields[issue.path] ??= []).push(issue.message);
            }
            return { fields };
        }
        case "invalid_credentials":
            return { message: "Invalid email or password.", fields: {} };
        case "rate_limited":
            return {
                message: `Too many attempts. Try again ${waitFor(error.retryAfter)}.`,
                fields: {},
            };
        case "network_error":
            return { message: error.message, fields: {} };
        default:
            return { message: "Something went wrong. Try again.", fields: {} };
    }
}

function waitFor(seconds: number | undefined): string {
    if (seconds === undefined) {
        return "later";
    }
    if (seconds <= 60) {
        return "in a minute";
    }
    const minutes = Math.ceil(seconds / 60);
    return `in ${minutes} minutes`;
}
