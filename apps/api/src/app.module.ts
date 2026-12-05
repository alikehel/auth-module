import { AuthenticationModule } from "@nestjs/authentication";
import { Module, StandardSchemaValidationPipe } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { APP_FILTER, APP_GUARD, APP_PIPE } from "@nestjs/core";
import { MongooseModule } from "@nestjs/mongoose";
import { EvlogModule } from "evlog/nestjs";
import { ThrottlerModule } from "@nestjs/throttler";
import { AuthModule } from "./modules/auth/auth.module.js";
import { RateLimitGuard } from "./common/rate-limiting/rate-limit.guard.js";
import { rateLimits } from "./common/rate-limiting/rate-limits.config.js";
import { type Env, envSchema } from "./common/config/env.schema.js";
import { AllExceptionsFilter } from "./common/errors/all-exceptions.filter.js";
import { ValidationFailedException } from "./common/errors/validation-failed.exception.js";
import { requestLogging } from "./common/logging/logging.config.js";
import { HealthModule } from "./modules/health/health.module.js";
import { UsersModule } from "./modules/users/users.module.js";

@Module({
    imports: [
        EvlogModule.forRoot(requestLogging),
        ConfigModule.forRoot({ isGlobal: true, validationSchema: envSchema }),
        MongooseModule.forRootAsync({
            inject: [ConfigService],
            useFactory: (config: ConfigService<Env, true>) => ({
                uri: config.get("MONGODB_URI", { infer: true }),
                // Wait for the indexes: the unique index on the email must exist before the first sign up.
                waitForModelInit: true,
                // Answer within 5 seconds when MongoDB is unreachable, not after the driver's default 30.
                serverSelectionTimeoutMS: 5000,
            }),
        }),
        ThrottlerModule.forRoot(rateLimits),
        // Registers a global guard: every route needs a session unless it is marked @Public().
        AuthenticationModule.forRootAsync({
            inject: [ConfigService],
            useFactory: (config: ConfigService<Env, true>) => ({
                session: {
                    // A session ends 7 days after sign in, or after a day without a request.
                    absoluteTtl: "7d",
                    idleTtl: "1d",
                    cookie: { secure: config.get("COOKIE_SECURE", { infer: true }) },
                },
            }),
        }),
        UsersModule,
        AuthModule,
        HealthModule,
    ],
    providers: [
        // In the root module, so it runs before the authentication guard and counts refused requests too.
        { provide: APP_GUARD, useClass: RateLimitGuard },
        { provide: APP_FILTER, useClass: AllExceptionsFilter },
        {
            // Validates every parameter that declares a schema: @Body({ schema }).
            provide: APP_PIPE,
            useValue: new StandardSchemaValidationPipe({
                exceptionFactory: (issues) => new ValidationFailedException(issues),
            }),
        },
    ],
})
export class AppModule {}
