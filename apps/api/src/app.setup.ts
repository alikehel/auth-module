import { ConfigService } from "@nestjs/config";
import type { NestExpressApplication } from "@nestjs/platform-express";
import type { Env } from "./common/config/env.schema.js";
import { configureDocs } from "./common/openapi/openapi.setup.js";
import { configureLogging } from "./common/logging/logging.config.js";
import { requestId } from "./common/logging/request-id.middleware.js";

/** Everything done to the application before it listens. The tests call it too, so they run what production runs. */
export function configureApp(app: NestExpressApplication): void {
    const config = app.get<ConfigService<Env, true>>(ConfigService);
    configureLogging(config.get("NODE_ENV", { infer: true }));
    // First, so that even a request refused below has an id.
    app.use(requestId);
    // Both run before body parsing and guards. A write that a browser sends from another site is answered 403
    // on every route, public ones included: that is what stops a foreign page from signing this browser in.
    app.enableCsrfProtection();
    app.useSecurityHeaders();
    // Rate limits count per client address, so behind a proxy the address must be the client's, not the proxy's.
    app.set("trust proxy", config.get("TRUST_PROXY", { infer: true }));
    app.setGlobalPrefix("api", { exclude: ["health/live", "health/ready"] });
    // The largest valid request is a sign up, well under 1 kB.
    app.useBodyParser("json", { limit: "10kb" });
    // Close the HTTP server and the MongoDB connection on SIGTERM and SIGINT.
    app.enableShutdownHooks();
    if (config.get("API_DOCS", { infer: true })) {
        // The authentication package names the cookie `__Host-sid` when it is Secure and `sid` when it is not.
        configureDocs(app, config.get("COOKIE_SECURE", { infer: true }) ? "__Host-sid" : "sid");
    }
}
