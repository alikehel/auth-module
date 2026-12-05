# syntax=docker/dockerfile:1

# One build stage for the whole workspace, then two small images: the API and the web server.
FROM node:26-alpine AS build
WORKDIR /app
RUN npm install --global pnpm@12.26.0

# Manifests first, so the dependency layer is rebuilt only when a dependency changes.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
COPY apps/e2e/package.json apps/e2e/
COPY apps/web/package.json apps/web/
COPY packages/shared/package.json packages/shared/
RUN --mount=type=cache,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile --ignore-scripts

COPY . .
RUN pnpm --filter @auth-module/shared build \
    && pnpm --filter api build \
    && pnpm --filter web build
# The API with its production dependencies only, as a folder that stands on its own.
RUN pnpm --filter api deploy --prod --legacy /out/api


FROM node:26-alpine AS api
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build --chown=node:node /out/api ./
# The image's unprivileged user.
USER node
EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=3s --start-period=10s --retries=3 \
    CMD node -e "fetch('http://127.0.0.1:3000/health/ready').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"
CMD ["node", "dist/main.js"]


# Serves the built pages and passes /api on to the API, so the browser sees one origin.
FROM nginxinc/nginx-unprivileged:1.29-alpine AS web
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/apps/web/dist /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=3s --retries=3 \
    CMD wget --quiet --spider http://127.0.0.1:8080/ || exit 1
