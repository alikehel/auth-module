import { describe, expect, it } from "vite-plus/test";
import { errorBodySchema, errorCodes } from "./index.ts";

const body = {
    statusCode: 400,
    error: "Bad Request",
    message: "Validation failed",
    errorCode: errorCodes.validationFailed,
};

describe("error body", () => {
    it("accepts an error with and without issues", () => {
        expect(errorBodySchema.safeParse(body).success).toBe(true);
        expect(
            errorBodySchema.safeParse({
                ...body,
                issues: [{ path: "password", message: "Add at least one number" }],
            }).success,
        ).toBe(true);
    });

    it("refuses anything that is not the error body, such as a proxy's own answer", () => {
        expect(errorBodySchema.safeParse({ message: "Bad Gateway" }).success).toBe(false);
        expect(errorBodySchema.safeParse(null).success).toBe(false);
    });

    it("writes every code in snake_case", () => {
        for (const code of Object.values(errorCodes)) {
            expect(code).toMatch(/^[a-z]+(_[a-z]+)*$/);
        }
    });
});
