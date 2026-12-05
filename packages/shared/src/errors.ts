import { z } from "zod";

/**
 * The codes this API gives a meaning to. Any other error carries the snake_case name of its HTTP
 * status (`not_found`, `payload_too_large`). Code branches on these, never on a message.
 */
export const errorCodes = {
    validationFailed: "validation_failed",
    emailTaken: "email_taken",
    invalidCredentials: "invalid_credentials",
    missingCredentials: "missing_credentials",
    forbidden: "forbidden",
    rateLimited: "rate_limited",
    internalError: "internal_error",
} as const;

export type ErrorCode = (typeof errorCodes)[keyof typeof errorCodes];

export const issueSchema = z.object({
    /** The field the rule belongs to, with dots for nested fields: `size.width`. */
    path: z.string().meta({ example: "password" }),
    message: z.string().meta({ example: "Add at least one number" }),
});

/** The body of every error the API answers with. */
export const errorBodySchema = z.object({
    statusCode: z.number().int().meta({ example: 400 }),
    /** The name of the status: "Not Found". */
    error: z.string().meta({ example: "Bad Request" }),
    /** For people. */
    message: z.string().meta({ example: "Validation failed" }),
    /** For code. */
    errorCode: z.string().meta({
        description: "Stable and machine-readable: branch on this, not on the message.",
        example: errorCodes.validationFailed,
    }),
    issues: z
        .array(issueSchema)
        .optional()
        .meta({ description: "Only with `validation_failed`: one entry per broken rule." }),
});

export type Issue = z.output<typeof issueSchema>;
export type ErrorBody = z.output<typeof errorBodySchema>;
