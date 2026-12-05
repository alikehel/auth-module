import type { NestExpressApplication } from "@nestjs/platform-express";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";

/** Starts the application as a fresh import, because the environment is read when the root module is loaded. */
async function start(): Promise<NestExpressApplication> {
    vi.resetModules();
    const { AppModule } = await import("../../src/app.module.js");
    const { configureApp } = await import("../../src/app.setup.js");
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    const app = moduleRef.createNestApplication<NestExpressApplication>();
    configureApp(app);
    await app.init();
    return app;
}

describe("API docs", () => {
    let app: NestExpressApplication;

    afterEach(async () => {
        await app.close();
        vi.unstubAllEnvs();
    });

    it("are off when API_DOCS is off", async () => {
        vi.stubEnv("API_DOCS", "false");
        app = await start();

        await request(app.getHttpServer()).get("/api/docs").expect(404);
        await request(app.getHttpServer()).get("/api/docs-json").expect(404);
    });

    it("serve a page and a document when API_DOCS is on", async () => {
        vi.stubEnv("API_DOCS", "true");
        app = await start();

        await request(app.getHttpServer())
            .get("/api/docs")
            .expect(200)
            .expect("Content-Type", /html/);
        const { body: document } = await request(app.getHttpServer())
            .get("/api/docs-json")
            .expect(200);

        expect(Object.keys(document.paths).toSorted()).toEqual([
            "/api/auth/sign-in",
            "/api/auth/sign-out",
            "/api/auth/sign-up",
            "/api/users/me",
            "/health/live",
            "/health/ready",
        ]);
    });

    it("describe each body with the rules the API enforces", async () => {
        vi.stubEnv("API_DOCS", "true");
        app = await start();

        const { body: document } = await request(app.getHttpServer())
            .get("/api/docs-json")
            .expect(200);
        const text = JSON.stringify(document);
        const schemaOf = (node: any): any =>
            node.$ref ? document.components.schemas[node.$ref.split("/").at(-1)] : node;

        const signUp = document.paths["/api/auth/sign-up"].post;
        const signUpBody = schemaOf(signUp.requestBody.content["application/json"].schema);
        expect(Object.keys(signUpBody.properties).toSorted()).toEqual([
            "email",
            "name",
            "password",
        ]);
        expect(schemaOf(signUpBody.properties.name).minLength).toBe(3);
        expect(schemaOf(signUpBody.properties.password).minLength).toBe(8);
        expect(Object.keys(signUp.responses).toSorted()).toEqual([
            "201",
            "400",
            "403",
            "409",
            "429",
        ]);

        const me = document.paths["/api/users/me"].get;
        expect(Object.keys(me.responses).toSorted()).toEqual(["200", "401", "429"]);
        expect(me.security).toEqual([{ session: [] }]);
        const user = schemaOf(me.responses["200"].content["application/json"].schema);
        expect(Object.keys(user.properties).toSorted()).toEqual([
            "createdAt",
            "email",
            "id",
            "name",
        ]);

        expect(text).toContain("errorCode");
        expect(text).not.toContain("passwordHash");
    });
});
