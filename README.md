# Auth Module

A sign up and sign in module: a React app, a NestJS API and MongoDB. A user creates an account, signs in, reaches a protected page and signs out.

- **Web:** React 19, TypeScript, TanStack Router, Query and Form, Tailwind, shadcn/ui
- **API:** NestJS 12, MongoDB through Mongoose, server-side sessions in an HttpOnly cookie
- **Shared:** one set of Zod schemas that both sides validate with
- **Tooling:** pnpm workspaces, Vite+ (build, lint, format, test), Docker, GitHub Actions

## Run it

You need Docker.

```bash
docker compose up --build
```

Then open <http://localhost:8080>. The API docs are at <http://localhost:8080/api/docs>.

This starts three containers: MongoDB, the API, and an nginx server that serves the built pages and passes `/api` on to the API.

## Develop

You need Node.js 22.18 or newer (CI and the images run 26, the version in `.node-version`), pnpm and Docker.

```bash
pnpm install
cp apps/api/.env.example apps/api/.env
docker compose -f compose.yaml -f compose.dev.yaml up -d mongo
pnpm dev
```

The web app is at <http://localhost:5173> and the API at <http://localhost:3000>. The dev server passes `/api` on to the API, so the browser sees one origin in development too.

`compose.dev.yaml` publishes MongoDB on `127.0.0.1:27017` for the dev server and the API tests. Without it, as in `docker compose up --build`, only the API container can reach MongoDB.

| Command                                  | What it does                                                      |
| ---------------------------------------- | ----------------------------------------------------------------- |
| `pnpm ready`                             | Builds everything, checks format, lint and types, runs every test |
| `pnpm --filter api test`                 | API tests, against the real MongoDB from `docker compose`         |
| `pnpm --filter web test`                 | Form tests in a simulated browser                                 |
| `pnpm --filter @auth-module/shared test` | Tests for the field rules                                         |
| `pnpm --filter e2e test:e2e`             | The browser tests, against the Docker stack on port 8080          |

The browser tests need a browser once: `pnpm --filter e2e exec playwright install --only-shell chromium`. They sign up real accounts from one address, so for repeated runs start the stack with a higher sign-up limit: `RATE_LIMIT_SIGN_UP=1000 docker compose up --build`.

## How it is built

```text
apps/api/src
  modules/                      one folder per feature (auth, users, health): module, controller
                                and service at its root, every other file in a folder named after
                                its kind (schemas/, providers/, stores/)
  common/                       app-wide code, one folder per concern (config, errors,
                                logging, openapi, rate-limiting)
apps/api/test                   end-to-end tests, laid out like src (common/, modules/), with
                                their helpers in support/
apps/e2e                        browser tests, against the running stack
apps/web/src
  routes/                       the pages: /sign-up, /sign-in and / (guards and layout only)
  features/auth/                the auth feature:
    api/                        the current-user query and the calls to sign up, sign in, sign out
    components/                 the two forms and the page around them
  components/form/              form parts any feature can use
  components/page/              the pending, error and not-found pages
  components/ui/                shadcn/ui components, generated
  hooks/                        hooks any feature can use
  lib/                          the API client and small helpers
packages/shared/src             field rules, the user and the error body, as Zod schemas
docker/                         nginx config for the web image
docs/adr                        the decisions that are hard to undo, and why
docs/specs                      the spec the build followed
docs/tickets                    the tickets the spec was cut into
```

```text
browser ──► web server (nginx, or Vite in dev) ──► static pages
                    │
                    └── /api/* ──► NestJS API ──► MongoDB (users, sessions)
```

**One origin.** The pages and the API are served from the same origin. The session cookie can then be `SameSite=Lax` with no CORS setup at all, and the browser never needs a token in JavaScript. See [ADR 0003](docs/adr/0003-one-origin-for-web-and-api.md).

**One set of rules.** The field rules (email, name of at least 3 characters, password of at least 8 with a letter, a number and a special character) are written once in `packages/shared`. The forms use them to show errors before sending, and the API uses the same schemas to decide. See [ADR 0002](docs/adr/0002-one-set-of-zod-schemas.md).

**Server-side sessions.** Signing in creates a session document in MongoDB and sets a cookie holding a random token. Only the token's SHA-256 hash is stored. Signing out deletes the session, so a copied cookie stops working at once. See [ADR 0001](docs/adr/0001-server-side-sessions-not-jwts.md).

### API

| Method | Path                 | Auth    | Success                   | Errors                                             |
| ------ | -------------------- | ------- | ------------------------- | -------------------------------------------------- |
| POST   | `/api/auth/sign-up`  | none    | 201, the user, cookie set | 400 `validation_failed`, 409 `email_taken`         |
| POST   | `/api/auth/sign-in`  | none    | 200, the user, cookie set | 400 `validation_failed`, 401 `invalid_credentials` |
| POST   | `/api/auth/sign-out` | session | 204, cookie cleared       | 401 `missing_credentials`                          |
| GET    | `/api/users/me`      | session | 200, the user             | 401 `missing_credentials`                          |
| GET    | `/health/live`       | none    | 200                       |                                                    |
| GET    | `/health/ready`      | none    | 200 when MongoDB answers  | 503 with the health report                         |

Any `/api` route can also answer 429 `rate_limited` with a `Retry-After` header, and any write can answer 403 `forbidden` when it comes from another site.

Every error has the same body. The app branches on `errorCode`, never on the wording:

```json
{
    "statusCode": 400,
    "error": "Bad Request",
    "message": "Validation failed",
    "errorCode": "validation_failed",
    "issues": [{ "path": "password", "message": "Add at least one number" }]
}
```

### Configuration

The API reads its environment once at startup and refuses to start if a value is wrong, naming each bad variable. See [apps/api/.env.example](apps/api/.env.example).

| Variable                     | Default       | Meaning                                                                     |
| ---------------------------- | ------------- | --------------------------------------------------------------------------- |
| `NODE_ENV`                   | `development` | `development`, `test` or `production`                                       |
| `PORT`                       | `3000`        | The port the API listens on                                                 |
| `MONGODB_URI`                | required      | MongoDB connection string                                                   |
| `COOKIE_SECURE`              | `true`        | Send the session cookie over HTTPS only. `false` only for a plain-HTTP demo |
| `TRUST_PROXY`                | `0`           | How many reverse proxies sit in front of the API                            |
| `API_DOCS`                   | `false`       | Serve the interactive docs at `/api/docs`                                   |
| `RATE_LIMIT`                 | `100`         | Requests per minute per address, on every route                             |
| `RATE_LIMIT_SIGN_UP`         | `10`          | Sign-ups per 15 minutes per address                                         |
| `RATE_LIMIT_SIGN_IN`         | `30`          | Sign-in attempts per 15 minutes per address                                 |
| `RATE_LIMIT_SIGN_IN_ACCOUNT` | `5`           | Sign-in attempts per 15 minutes for one email from one address              |

## Security decisions

- **Passwords** are hashed with scrypt (N=2^17, about 128 MiB per hash) and never logged or returned. A password is normalised to NFKC before hashing, so the same password typed on two keyboards matches.
- **The session cookie** is `HttpOnly`, `SameSite=Lax`, `Secure` and `__Host-` prefixed. A session lasts 7 days at most and ends after 1 day without use. The API checks this on every request.
- **Sign in gives one answer** for an unknown email and for a wrong password, and takes the same time for both, so it does not say which emails have accounts. Sign up does say when an email is taken. That is a deliberate trade for a usable form, and the sign-up rate limit is what bounds it.
- **Cross-site writes are refused.** Every `POST` is checked with `Sec-Fetch-Site`, or `Origin` against `Host` in older browsers, before any handler runs.
- **Rate limits:** 100 requests a minute per address on every route. Sign in: 5 attempts per 15 minutes for one email from one address, and 30 per address. Sign up: 10 per 15 minutes per address. A client over a limit is refused for 15 minutes from its last refused attempt. Every limit is a setting.
- **Input** is validated against the shared schemas, unknown fields are dropped, and bodies over 10 kB are refused.
- **Security headers** on the API (Nest's built-in set) and on the pages (a strict Content-Security-Policy in nginx).
- **Errors** never carry internals. An unexpected failure answers `internal_error`, and its cause goes to the log only.
- **Containers** run as an unprivileged user with a read-only file system and no extra capabilities.

## Logging

The API writes one structured event per request: JSON in production, a readable block in development. It carries the method, path, status, duration, a request id, the user id when there is one, how an auth action went, and the error code. It never carries a password, a cookie or a token, and a test checks that.

```json
{
    "method": "POST",
    "path": "/api/auth/sign-in",
    "requestId": "02b800d4-…",
    "auth": { "action": "sign_in", "outcome": "failure" },
    "errorCode": "invalid_credentials",
    "status": 401,
    "durationMs": 212,
    "level": "info",
    "service": "auth-module-api"
}
```

The same id comes back in the `X-Request-Id` response header, so a user's report can be matched to its log line.

## Testing

- **Field rules:** unit tests in `packages/shared`.
- **API:** end-to-end tests that start the real application against a real MongoDB and send HTTP requests. They cover sign up, sign in, sign out, the session store, expiry, cross-site refusal, rate limits, the error body, logging, the docs and startup with a bad configuration.
- **Forms:** component tests that render the real forms and replace only `fetch`.
- **Browser tests:** in `apps/e2e`, Playwright drives a real browser against the Docker images: sign up, sign in, the protected page and its redirects, sign out. Nothing is mocked.
- **CI** runs all of it on every push: one job for build, checks and tests, one for the browser tests against the Docker stack.

## What comes next for production

- Serve it behind HTTPS with HSTS, and leave `COOKIE_SECURE` on.
- Email verification and password reset.
- A limit on sign-in attempts per email from any address. It stops guessing spread over many addresses, at the cost that anyone can keep a user out for a while, so it needs an unlock path first.
- Move the rate limit counters to Redis. They are in memory now, which is right for one instance only.
- Ship the logs to a collector, and add metrics and alerts on error rate and sign-in failures.
- MongoDB with authentication, a replica set and backups.
- Let a user see and end their other sessions.
- A drain timeout on shutdown, so a deploy lets requests in flight finish.
- Dependency and image scanning in CI, and a deploy step.

## More

- [GLOSSARY.md](GLOSSARY.md): the words this project uses
- [DESIGN.md](DESIGN.md): the visual rules of the pages
- [docs/adr](docs/adr): decision records
- [AI.md](AI.md): how AI was used to build this
