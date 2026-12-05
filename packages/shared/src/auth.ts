import { z } from "zod";

export const EMAIL_MAX_LENGTH = 254;
export const NAME_MIN_LENGTH = 3;
export const NAME_MAX_LENGTH = 100;
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;

// Unicode classes, so a password in Arabic or with Arabic-Indic digits counts too.
const LETTER = /\p{L}/u;
const NUMBER = /\p{N}/u;
// Anything that is not a letter, a number or whitespace.
const SPECIAL = /[^\p{L}\p{N}\s]/u;

const tooLong = (max: number) => `Use at most ${max} characters`;
const tooShort = (min: number) => `Use at least ${min} characters`;

// Normalised first, so " Ada@Example.com " and "ada@example.com" are one address.
export const emailSchema = z
    .string()
    .trim()
    .normalize()
    .toLowerCase()
    .pipe(z.email("Enter a valid email address").max(EMAIL_MAX_LENGTH, tooLong(EMAIL_MAX_LENGTH)));

export const nameSchema = z
    .string()
    .trim()
    .min(NAME_MIN_LENGTH, tooShort(NAME_MIN_LENGTH))
    .max(NAME_MAX_LENGTH, tooLong(NAME_MAX_LENGTH));

/** The password is kept exactly as typed: no trimming, spaces count. */
export const newPasswordSchema = z
    .string()
    .min(PASSWORD_MIN_LENGTH, tooShort(PASSWORD_MIN_LENGTH))
    .max(PASSWORD_MAX_LENGTH, tooLong(PASSWORD_MAX_LENGTH))
    .regex(LETTER, "Add at least one letter")
    .regex(NUMBER, "Add at least one number")
    .regex(SPECIAL, "Add at least one special character");

/** The same rules one by one, for a checklist that updates while the user types. */
export const passwordRules = [
    {
        id: "length",
        label: `At least ${PASSWORD_MIN_LENGTH} characters`,
        isMet: (password: string) => password.length >= PASSWORD_MIN_LENGTH,
    },
    {
        id: "letter",
        label: "At least one letter",
        isMet: (password: string) => LETTER.test(password),
    },
    {
        id: "number",
        label: "At least one number",
        isMet: (password: string) => NUMBER.test(password),
    },
    {
        id: "special",
        label: "At least one special character",
        isMet: (password: string) => SPECIAL.test(password),
    },
] as const;

export const signUpSchema = z.object({
    email: emailSchema,
    name: nameSchema,
    password: newPasswordSchema,
});

/** Sign in checks the email format only: a password set under older rules must still work. */
export const signInSchema = z.object({
    email: emailSchema,
    password: z
        .string()
        .min(1, "Enter your password")
        .max(PASSWORD_MAX_LENGTH, tooLong(PASSWORD_MAX_LENGTH)),
});

/** The user as the API returns it. There is no password hash to leave out: it never leaves the API. */
export const userSchema = z.object({
    id: z.string(),
    email: z.email(),
    name: z.string(),
    createdAt: z.iso.datetime(),
});

export type SignUpInput = z.input<typeof signUpSchema>;
export type SignUp = z.output<typeof signUpSchema>;
export type SignInInput = z.input<typeof signInSchema>;
export type SignIn = z.output<typeof signInSchema>;
export type User = z.output<typeof userSchema>;
