import { Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { AppModule } from "./app.module.js";
import { configureApp } from "./app.setup.js";
import type { Env } from "./common/config/env.schema.js";

const app = await NestFactory.create<NestExpressApplication>(AppModule);
configureApp(app);

const config = app.get<ConfigService<Env, true>>(ConfigService);
if (!config.get("COOKIE_SECURE", { infer: true })) {
    new Logger("Bootstrap").warn(
        "COOKIE_SECURE is off: the session cookie will also travel over plain HTTP. Use this for a local demo only.",
    );
}
await app.listen(config.get("PORT", { infer: true }), "0.0.0.0");
