import { emailSchema } from "@auth-module/shared";
import type { ExecutionContext } from "@nestjs/common";
import { Injectable } from "@nestjs/common";
import {
    minutes,
    normalizeIp,
    ThrottlerException,
    ThrottlerGuard,
    type ThrottlerLimitDetail,
    type ThrottlerModuleOptions,
} from "@nestjs/throttler";

interface RequestLike {
    ip?: string;
    body?: { email?: unknown };
}

/** The email a request body names, normalised as the API stores it, or `""` when there is none. */
function accountEmail(request: RequestLike): string {
    // The guard runs before validation, so the body is still whatever the client sent.
    const parsed = emailSchema.safeParse(request.body?.email);
    return parsed.success ? parsed.data : "";
}

/**
 * Two counters, and a request counts against both. Each route can tighten them with `@Throttle()`.
 * The counters live in this process's memory, which is right for one instance only.
 */
export const rateLimits: ThrottlerModuleOptions = [
    // Per IP address, on every route.
    { name: "default", ttl: minutes(1), limit: 100 },
    // Per email and IP address together, wherever the body names an email. A limit per IP address alone
    // cannot be low enough to stop guessing at one account: an office shares one address.
    {
        name: "account",
        ttl: minutes(15),
        limit: 5,
        skipIf: (context) => !accountEmail(context.switchToHttp().getRequest<RequestLike>()),
        // normalizeIp() counts an IPv6 /64 as one address, so a client cannot rotate through its subnet.
        getTracker: (request: RequestLike) =>
            `${accountEmail(request)}|${normalizeIp(request.ip ?? "")}`,
    },
];

/** The limits of the two routes that check or set a password. */
export const SIGN_IN_LIMITS = {
    default: { ttl: minutes(15), limit: 30 },
    account: { ttl: minutes(15), limit: 5 },
};
export const SIGN_UP_LIMITS = {
    default: { ttl: minutes(15), limit: 10 },
};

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
