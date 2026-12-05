import type { NestExpressApplication } from "@nestjs/platform-express";

/** Everything done to the application before it listens. The tests call it too, so they run what production runs. */
export function configureApp(app: NestExpressApplication): void {
    // Both run before body parsing and guards. A write that a browser sends from another site is answered 403
    // on every route, public ones included: that is what stops a foreign page from signing this browser in.
    app.enableCsrfProtection();
    app.useSecurityHeaders();
    app.setGlobalPrefix("api", { exclude: ["health/live", "health/ready"] });
    // The largest valid request is a sign up, well under 1 kB.
    app.useBodyParser("json", { limit: "10kb" });
    // Close the HTTP server and the MongoDB connection on SIGTERM and SIGINT.
    app.enableShutdownHooks();
}
