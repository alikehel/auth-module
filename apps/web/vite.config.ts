import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig, lazyPlugins } from "vite-plus";

export default defineConfig({
    resolve: { tsconfigPaths: true },
    server: {
        // The pages and the API share one origin, as they do in production. The Host header is passed on
        // as the browser sent it, because the API compares it with Origin to refuse cross-site requests.
        proxy: { "/api": "http://localhost:3000" },
    },
    test: {
        environment: "jsdom",
        include: ["src/**/*.test.{ts,tsx}"],
        setupFiles: ["src/test/setup.ts"],
    },
    plugins: lazyPlugins(() => [
        tailwindcss(),
        tanstackRouter({ target: "react", autoCodeSplitting: true }),
        viteReact(),
    ]),
});
