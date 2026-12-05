import { Public } from "@nestjs/authentication";
import { Controller, Get, UseFilters } from "@nestjs/common";
import { BaseExceptionFilter } from "@nestjs/core";
import { ApiTags } from "@nestjs/swagger";
import { SkipThrottle } from "@nestjs/throttler";
import { HealthCheck, HealthCheckService, MongooseHealthIndicator } from "@nestjs/terminus";

// A failed check is answered by the framework's own filter, so the body is the health report, not the API's error body.
@UseFilters(BaseExceptionFilter)
@Public()
@SkipThrottle()
@ApiTags("health")
@Controller("health")
export class HealthController {
    constructor(
        private readonly health: HealthCheckService,
        private readonly mongoose: MongooseHealthIndicator,
    ) {}

    /** Liveness: the process answers. It checks no dependency, because a restart does not repair a database. */
    @Get("live")
    @HealthCheck()
    live() {
        return this.health.check([]);
    }

    /** Readiness: the API can serve requests, which it cannot do without MongoDB. */
    @Get("ready")
    @HealthCheck()
    ready() {
        return this.health.check([() => this.mongoose.pingCheck("mongodb").withTimeout("1s")]);
    }
}
