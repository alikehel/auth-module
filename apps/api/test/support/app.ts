import type { Type } from "@nestjs/common";
import { PasswordHasher } from "@nestjs/authentication";
import { getConnectionToken } from "@nestjs/mongoose";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { Test } from "@nestjs/testing";
import type { Connection } from "mongoose";
import { AppModule } from "../../src/app.module.js";
import { configureApp } from "../../src/app.setup.js";

interface CreateAppOptions {
    /** Extra controllers that exist only in a test, for example one that throws. */
    controllers?: Type[];
}

/** The application as `main.ts` builds it, with every collection emptied. */
export async function createApp({
    controllers = [],
}: CreateAppOptions = {}): Promise<NestExpressApplication> {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule], controllers })
        // scrypt is slow on purpose. The cheapest cost keeps the suite fast and changes nothing else.
        .overrideProvider(PasswordHasher)
        .useValue(new PasswordHasher({ logN: 10 }))
        .compile();
    const app = moduleRef.createNestApplication<NestExpressApplication>();
    configureApp(app);
    await app.init();

    // Documents are deleted rather than the database dropped, so the indexes built at startup stay.
    const connection = mongoConnection(app);
    await Promise.all(
        Object.values(connection.collections).map((collection) => collection.deleteMany({})),
    );

    return app;
}

export function mongoConnection(app: NestExpressApplication): Connection {
    return app.get<Connection>(getConnectionToken());
}
