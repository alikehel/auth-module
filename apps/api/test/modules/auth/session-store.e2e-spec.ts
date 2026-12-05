import { authenticationStoreContract } from "@nestjs/authentication/testing";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { afterAll, beforeAll, describe, it } from "vite-plus/test";
import { MongoSessionStore } from "../../../src/modules/auth/stores/mongo-session.store.js";
import { createApp } from "../../support/app.js";

/**
 * The authentication package ships the rules a session store must keep as test cases,
 * races included. They run here against the real store on a real MongoDB.
 */
describe("MongoDB session store", () => {
    let app: NestExpressApplication;

    beforeAll(async () => {
        app = await createApp();
    });

    afterAll(async () => {
        await app.close();
    });

    const cases = authenticationStoreContract(() => ({ sessions: app.get(MongoSessionStore) }), {
        contracts: ["sessions"],
        concurrent: true,
    });

    for (const contractCase of cases) {
        it(contractCase.name, () => contractCase.run());
    }
});
