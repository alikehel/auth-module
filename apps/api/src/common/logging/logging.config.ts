import { initLogger, type LoggerConfig } from "evlog";
import type { EvlogNestJSOptions } from "evlog/nestjs";

/**
 * One event per request: method, path, status, duration and request id come from the logger, and
 * the code adds who the user is, how an auth action went and the error code. Events are JSON lines
 * in production and readable blocks in development.
 */
export function loggerConfig(environment: string): LoggerConfig {
    return {
        env: { service: "auth-module-api", environment },
        // The tests read events through a drain instead of the terminal.
        silent: environment === "test",
    };
}

export function configureLogging(environment: string): void {
    initLogger(loggerConfig(environment));
}

export const requestLogging: EvlogNestJSOptions = {
    // Probes arrive every few seconds and say nothing new.
    exclude: ["/health/**"],
};
