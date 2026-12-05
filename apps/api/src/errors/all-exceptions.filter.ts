import { type ArgumentsHost, Catch, type ExceptionFilter } from "@nestjs/common";
import { HttpAdapterHost } from "@nestjs/core";
import type { Request } from "express";
import { createRequestLogger } from "evlog";
import { toErrorBody } from "./error-body.js";

/** The one place an error becomes a response, so every error has the same body. */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
    constructor(private readonly httpAdapterHost: HttpAdapterHost) {}

    catch(thrown: unknown, host: ArgumentsHost): void {
        const { httpAdapter } = this.httpAdapterHost;
        const http = host.switchToHttp();
        const response = http.getResponse<unknown>();
        const body = toErrorBody(thrown);

        const request = http.getRequest<Request>();
        // A request refused before the logging middleware ran (a cross-site write, a body that
        // could not be parsed) has no logger yet, and still gets its one event.
        const isLate = !request.log;
        const log =
            request.log ??
            createRequestLogger({
                method: request.method,
                path: request.path,
                requestId: String(request.headers["x-request-id"]),
            });
        log.set({ errorCode: body.errorCode });
        if (body.statusCode >= 500) {
            // The client gets no detail, so the log is the only place the cause goes.
            log.error(thrown instanceof Error ? thrown : new Error(String(thrown)));
        }
        if (isLate) {
            log.set({ status: body.statusCode });
            log.emit();
        }
        if (httpAdapter.isHeadersSent(response)) {
            httpAdapter.end(response);
            return;
        }
        httpAdapter.reply(response, body, body.statusCode);
    }
}
