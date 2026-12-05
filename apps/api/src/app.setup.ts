import type { NestExpressApplication } from "@nestjs/platform-express";

/** Everything done to the application before it listens. The tests call it too, so they run what production runs. */
export function configureApp(app: NestExpressApplication): void {
    app.setGlobalPrefix("api", { exclude: ["health/live", "health/ready"] });
    // The largest valid request is a sign up, well under 1 kB.
    app.useBodyParser("json", { limit: "10kb" });
    // Close the HTTP server and the MongoDB connection on SIGTERM and SIGINT.
    app.enableShutdownHooks();
}
