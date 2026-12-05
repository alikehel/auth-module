import { z } from "zod";

/** Every environment variable the API reads. Checked once at startup, so a bad value stops the process there. */
export const envSchema = z.object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    MONGODB_URI: z
        .string()
        .regex(/^mongodb(\+srv)?:\/\/.+/, "Use a mongodb:// or mongodb+srv:// connection string"),
    // Off only where the app is served over plain HTTP on a host other than localhost.
    COOKIE_SECURE: z.stringbool().default(true),
});

export type Env = z.output<typeof envSchema>;
