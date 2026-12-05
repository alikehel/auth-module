import { z } from "zod";

/** Every environment variable the API reads. Checked once at startup, so a bad value stops the process there. */
const limit = (fallback: number) => z.coerce.number().int().min(1).default(fallback);

export const envSchema = z.object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    MONGODB_URI: z
        .string()
        .regex(/^mongodb(\+srv)?:\/\/.+/, "Use a mongodb:// or mongodb+srv:// connection string"),
    // Off only where the app is served over plain HTTP on a host other than localhost.
    COOKIE_SECURE: z.stringbool().default(true),
    // Serves the interactive API docs at /api/docs. Off unless asked for.
    API_DOCS: z.stringbool().default(false),
    // How many reverse proxies sit in front of the API. The client address is read from X-Forwarded-For
    // only when this is above 0: trusting the header with no proxy would let a client pick its own address.
    TRUST_PROXY: z.coerce.number().int().min(0).default(0),
    // Rate limits. Requests per minute on every route, then attempts per 15 minutes: sign-ups per
    // address, sign-ins per address, and sign-ins for one email from one address.
    RATE_LIMIT: limit(100),
    RATE_LIMIT_SIGN_UP: limit(10),
    RATE_LIMIT_SIGN_IN: limit(30),
    RATE_LIMIT_SIGN_IN_ACCOUNT: limit(5),
});

export type Env = z.output<typeof envSchema>;
