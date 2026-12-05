import { type ArgumentsHost, Catch, type ExceptionFilter, Logger } from "@nestjs/common";
import { HttpAdapterHost } from "@nestjs/core";
import { toErrorBody } from "./error-body.js";

/** The one place an error becomes a response, so every error has the same body. */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
    private readonly logger = new Logger(AllExceptionsFilter.name);

    constructor(private readonly httpAdapterHost: HttpAdapterHost) {}

    catch(thrown: unknown, host: ArgumentsHost): void {
        const { httpAdapter } = this.httpAdapterHost;
        const response = host.switchToHttp().getResponse<unknown>();
        const body = toErrorBody(thrown);

        if (body.statusCode >= 500) {
            // The client gets no detail, so the log is the only place it goes.
            this.logger.error(thrown);
        }
        if (httpAdapter.isHeadersSent(response)) {
            httpAdapter.end(response);
            return;
        }
        httpAdapter.reply(response, body, body.statusCode);
    }
}
