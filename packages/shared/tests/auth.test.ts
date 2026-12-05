import { describe, expect, it } from "vite-plus/test";
import { passwordRules, signInSchema, signUpSchema, userSchema } from "../src/index.ts";

const valid = { email: "ada@example.com", name: "Ada Lovelace", password: "Abcdef1!" };

function issuesFor(input: unknown, field: string) {
    const result = signUpSchema.safeParse(input);
    if (result.success) return [];
    return result.error.issues
        .filter((issue) => issue.path[0] === field)
        .map((issue) => issue.message);
}

describe("sign up: email", () => {
    it("trims and lowercases the email", () => {
        const result = signUpSchema.parse({ ...valid, email: "  Ada@Example.COM " });
        expect(result.email).toBe("ada@example.com");
    });

    it.each(["", "ada", "ada@", "@example.com", "ada@example", "ada example@example.com"])(
        "rejects %j as an email",
        (email) => {
            expect(issuesFor({ ...valid, email }, "email")).toEqual([
                "Enter a valid email address",
            ]);
        },
    );

    it("accepts an email of 254 characters and rejects 255", () => {
        const domain = "@example.com";
        const at254 = "a".repeat(254 - domain.length) + domain;
        expect(signUpSchema.safeParse({ ...valid, email: at254 }).success).toBe(true);
        expect(issuesFor({ ...valid, email: "a" + at254 }, "email")).toEqual([
            "Use at most 254 characters",
        ]);
    });
});

describe("sign up: name", () => {
    it("trims the name", () => {
        expect(signUpSchema.parse({ ...valid, name: "  Ada  " }).name).toBe("Ada");
    });

    it("needs 3 characters after trimming", () => {
        expect(signUpSchema.safeParse({ ...valid, name: "Ada" }).success).toBe(true);
        expect(issuesFor({ ...valid, name: "Ad" }, "name")).toEqual(["Use at least 3 characters"]);
        expect(issuesFor({ ...valid, name: "  Ad  " }, "name")).toEqual([
            "Use at least 3 characters",
        ]);
    });

    it("accepts 100 characters and rejects 101", () => {
        expect(signUpSchema.safeParse({ ...valid, name: "a".repeat(100) }).success).toBe(true);
        expect(issuesFor({ ...valid, name: "a".repeat(101) }, "name")).toEqual([
            "Use at most 100 characters",
        ]);
    });
});

describe("sign up: password", () => {
    it.each([
        ["Abcdef1!", []],
        ["abcdefg1", ["Add at least one special character"]],
        ["abcdefg!", ["Add at least one number"]],
        ["1234567!", ["Add at least one letter"]],
        ["Abcde1!", ["Use at least 8 characters"]],
        [
            "abc",
            [
                "Use at least 8 characters",
                "Add at least one number",
                "Add at least one special character",
            ],
        ],
    ])("checks %j", (password, expected) => {
        expect(issuesFor({ ...valid, password }, "password")).toEqual(expected);
    });

    it("counts letters and numbers in any script", () => {
        expect(issuesFor({ ...valid, password: "كلمةسر١٢٣!" }, "password")).toEqual([]);
    });

    it("does not count a space as a special character", () => {
        expect(issuesFor({ ...valid, password: "abcdefg 1" }, "password")).toEqual([
            "Add at least one special character",
        ]);
    });

    it("keeps the password exactly as typed", () => {
        expect(signUpSchema.parse({ ...valid, password: " Abcdef1! " }).password).toBe(
            " Abcdef1! ",
        );
    });

    it("accepts 128 characters and rejects 129", () => {
        const at128 = "Aa1!" + "a".repeat(124);
        expect(issuesFor({ ...valid, password: at128 }, "password")).toEqual([]);
        expect(issuesFor({ ...valid, password: at128 + "a" }, "password")).toEqual([
            "Use at most 128 characters",
        ]);
    });
});

describe("password rules for the checklist", () => {
    it("lists the four rules a new password must meet", () => {
        expect(passwordRules.map((rule) => rule.label)).toEqual([
            "At least 8 characters",
            "At least one letter",
            "At least one number",
            "At least one special character",
        ]);
    });

    it.each([
        ["", [false, false, false, false]],
        ["abc", [false, true, false, false]],
        ["abcdefgh", [true, true, false, false]],
        ["abcdefg1", [true, true, true, false]],
        ["Abcdef1!", [true, true, true, true]],
    ])("marks which rules %j meets", (password, expected) => {
        expect(passwordRules.map((rule) => rule.isMet(password))).toEqual(expected);
    });

    // The checklist and the schema state the same rules twice. This keeps them from drifting apart.
    // The schema also caps the length at 128, which the form shows as a field error, not a fifth tick.
    it.each([
        "",
        "abc",
        "abcdefgh",
        "abcdefg1",
        "ABCDEFG!",
        "1234567!",
        "Abcde1!",
        "Abcdef1!",
        "pässwörd 1!",
    ])("agrees with the schema about %j", (password) => {
        const checklistPasses = passwordRules.every((rule) => rule.isMet(password));
        const schemaPasses = signUpSchema.safeParse({
            email: "ada@example.com",
            name: "Ada Lovelace",
            password,
        }).success;

        expect(checklistPasses).toBe(schemaPasses);
    });
});

describe("sign up", () => {
    it("drops fields it does not know", () => {
        expect(signUpSchema.parse({ ...valid, role: "admin" })).toEqual(valid);
    });
});

describe("sign in", () => {
    it("normalises the email the same way as sign up", () => {
        expect(signInSchema.parse({ email: " Ada@Example.COM ", password: "x" })).toEqual({
            email: "ada@example.com",
            password: "x",
        });
    });

    it("accepts a password that would not pass today's sign-up rules", () => {
        expect(signInSchema.safeParse({ email: "ada@example.com", password: "old" }).success).toBe(
            true,
        );
    });

    it("rejects an empty password", () => {
        const result = signInSchema.safeParse({ email: "ada@example.com", password: "" });
        expect(result.error?.issues.map((issue) => issue.message)).toEqual(["Enter your password"]);
    });

    it("rejects a password longer than any sign up allows", () => {
        expect(
            signInSchema.safeParse({ email: "ada@example.com", password: "a".repeat(129) }).success,
        ).toBe(false);
    });
});

describe("user", () => {
    const user = {
        id: "665f1c2e9b1e8a0012345678",
        email: "ada@example.com",
        name: "Ada Lovelace",
        createdAt: "2026-12-05T12:00:00.000Z",
    };

    it("accepts the user the API returns", () => {
        expect(userSchema.parse(user)).toEqual(user);
    });

    it("never carries a password hash", () => {
        expect(userSchema.parse({ ...user, passwordHash: "$scrypt$..." })).toEqual(user);
    });
});
