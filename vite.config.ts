import { defineConfig } from "vite-plus";

export default defineConfig({
    staged: {
        "*": "vp check --fix",
    },
    fmt: {
        tabWidth: 4,
        ignorePatterns: [".claude/skills/**", "skills-lock.json"],
    },
    lint: {
        ignorePatterns: [".claude/skills/**"],
        jsPlugins: [{ name: "vite-plus", specifier: "vite-plus/oxlint-plugin" }],
        rules: { "vite-plus/prefer-vite-plus-imports": "error" },
        options: { typeAware: true, typeCheck: true },
        overrides: [
            {
                files: ["apps/api/**"],
                env: { node: true },
                rules: { "typescript/no-floating-promises": "error" },
            },
        ],
    },
    run: {
        cache: true,
    },
});
