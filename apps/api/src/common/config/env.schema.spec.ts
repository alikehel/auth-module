import { describe, expect, it } from "vite-plus/test";
import { envSchema } from "./env.schema.js";

const valid = { MONGODB_URI: "mongodb://127.0.0.1:27017/auth-module" };

function messagesFor(env: Record<string, string>): string[] {
    const result = envSchema.safeParse(env);
    return result.success
        ? []
        : result.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`);
}

describe("environment", () => {
    it("fills in the defaults", () => {
        expect(envSchema.parse(valid)).toEqual({
            ...valid,
            NODE_ENV: "development",
            PORT: 3000,
            COOKIE_SECURE: true,
            API_DOCS: false,
            RATE_LIMIT: 100,
            RATE_LIMIT_SIGN_UP: 10,
            RATE_LIMIT_SIGN_IN: 30,
            RATE_LIMIT_SIGN_IN_ACCOUNT: 5,
            TRUST_PROXY: 0,
        });
    });

    it("reads the port as a number", () => {
        expect(envSchema.parse({ ...valid, PORT: "8080" }).PORT).toBe(8080);
    });

    it("requires the MongoDB connection string", () => {
        expect(messagesFor({})).toHaveLength(1);
        expect(messagesFor({})[0]).toMatch(/^MONGODB_URI: /);
    });

    it.each(["localhost:27017/app", "postgres://localhost/app", "mongodb://"])(
        "refuses %s as a MongoDB connection string",
        (uri) => {
            expect(messagesFor({ MONGODB_URI: uri })).toEqual([
                "MONGODB_URI: Use a mongodb:// or mongodb+srv:// connection string",
            ]);
        },
    );

    it("accepts a mongodb+srv connection string", () => {
        expect(messagesFor({ MONGODB_URI: "mongodb+srv://cluster.example.net/app" })).toEqual([]);
    });

    it.each(["eighty", "0", "70000", "80.5"])("refuses %s as a port", (port) => {
        expect(messagesFor({ ...valid, PORT: port })[0]).toMatch(/^PORT: /);
    });

    it("refuses an environment name it does not know", () => {
        expect(messagesFor({ ...valid, NODE_ENV: "staging" })[0]).toMatch(/^NODE_ENV: /);
    });
});
