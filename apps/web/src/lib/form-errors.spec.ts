import { describe, expect, it } from "vite-plus/test";
import { ApiError } from "./api";
import { toFormFailure } from "./form-errors";

const rateLimited = (retryAfter?: number) =>
    toFormFailure(new ApiError(429, "rate_limited", "slow down", [], retryAfter)).message;

describe("the wait a rate-limited form names", () => {
    it.each([
        [1, "Too many attempts. Try again in a minute."],
        [60, "Too many attempts. Try again in a minute."],
        [61, "Too many attempts. Try again in 2 minutes."],
        [900, "Too many attempts. Try again in 15 minutes."],
        [undefined, "Too many attempts. Try again later."],
    ])("after %j seconds", (seconds, message) => {
        expect(rateLimited(seconds)).toBe(message);
    });
});

describe("a failure the form does not know", () => {
    it("gets a generic message, never the raw one", () => {
        expect(toFormFailure(new ApiError(418, "teapot", "internal detail"))).toEqual({
            message: "Something went wrong. Try again.",
            fields: {},
        });
        expect(toFormFailure(new TypeError("boom")).message).toBe(
            "Something went wrong. Try again.",
        );
    });
});
