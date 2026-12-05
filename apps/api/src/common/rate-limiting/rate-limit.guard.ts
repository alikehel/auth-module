import type { ExecutionContext } from "@nestjs/common";
import { Injectable } from "@nestjs/common";
import { ThrottlerException, ThrottlerGuard, type ThrottlerLimitDetail } from "@nestjs/throttler";

@Injectable()
export class RateLimitGuard extends ThrottlerGuard {
    /** Answers 429 with one `Retry-After` header, whichever counter refused the request. */
    protected override throwThrottlingException(
        context: ExecutionContext,
        detail: ThrottlerLimitDetail,
    ): Promise<void> {
        // The library names the header after the counter (`Retry-After-account`), which no client looks for.
        const response = context
            .switchToHttp()
            .getResponse<{ header(name: string, value: string): void }>();
        response.header("Retry-After", String(detail.timeToBlockExpire));
        throw new ThrottlerException("Too many attempts. Try again later.");
    }
}
