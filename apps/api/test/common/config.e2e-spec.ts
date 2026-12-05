import { Test } from "@nestjs/testing";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";

/** Starts the application as a fresh import, because the environment is read when the root module is loaded. */
async function start(): Promise<void> {
    vi.resetModules();
    const { AppModule } = await import("../../src/app.module.js");
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    await moduleRef.close();
}

describe("configuration", () => {
    afterEach(() => {
        vi.unstubAllEnvs();
    });

    it("starts with a valid environment", async () => {
        await expect(start()).resolves.toBeUndefined();
    });

    it("refuses to start with an invalid environment, and names every bad variable", async () => {
        vi.stubEnv("MONGODB_URI", "postgres://localhost/app");
        vi.stubEnv("PORT", "eighty");

        const failure = await start().then(
            () => undefined,
            (error: Error) => error.message,
        );

        expect(failure).toContain(
            "MONGODB_URI: Use a mongodb:// or mongodb+srv:// connection string",
        );
        expect(failure).toContain("PORT: ");
    });
});
