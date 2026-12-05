# Sign up, sign in and a protected application page

**Status:** ready-for-agent

Words in bold are defined in `GLOSSARY.md`. The decisions that shaped this spec are recorded in `docs/adr/`.

Stack: a NestJS 12 API on MongoDB (Mongoose), a React web app (Vite, TanStack Router, Query and Form, shadcn/ui), and Zod schemas shared by both. Authentication is built on NestJS's own `@nestjs/authentication` package, called "the authentication package" below.

## Problem Statement

A person who opens the app has no way to create an account, no way to prove who they are when they come back, and nothing in the app is reserved for people who have done both. Everything is either open to everyone or closed to everyone.

## Solution

A **Visitor** can **Sign up** with an email, a name and a password, and is signed in straight away. A returning **User** can **Sign in** with their **Credentials**. Being signed in is a **Session** that lasts until the **User** signs out or it expires. Signed-in users land on the **Application page**, which greets them and lets them **Sign out**. Visitors who open it are sent to the sign-in page.

## User Stories

### Sign up

1. As a visitor, I want to sign up with my email, my name and a password, so that I have an account.
2. As a visitor, I want to be signed in as soon as I sign up, so that I don't have to type my credentials twice.
3. As a visitor, I want to see what is wrong with a field next to that field, so that I can fix it before I submit.
4. As a visitor, I want a checklist that shows which password rules I have met as I type, so that I don't have to guess.
5. As a visitor, I want to type my password twice and be told when the two differ, so that a typo does not lock me out of my new account.
6. As a visitor, I want to show or hide the password I typed, so that I can check it.
7. As a visitor, I want to be told when my email already has an account, so that I can sign in instead.
8. As a visitor, I want my email to work whatever capital letters or spaces I typed around it, so that `Ada@Example.com` and `ada@example.com` are the same account.
9. As a visitor, I want the button to show that my request is in progress and ignore a second click, so that I don't create the request twice.
10. As a visitor, I want a link from sign up to sign in, so that I can switch if I already have an account.
11. As a visitor, I want what I typed to stay in the form when the request fails, so that I only fix what was wrong.

### Sign in

12. As a user, I want to sign in with my email and password, so that I can reach the application page.
13. As a user, I want one message when either the email or the password is wrong, so that the sign-in form does not confirm which emails have accounts.
14. As a user, I want to be told to wait when I have tried too many times, so that I know why I am blocked and for how long.
15. As a user, I want a link from sign in to sign up, so that I can create an account if I don't have one.
16. As a user, I want to stay signed in when I reload the page or come back within a day, so that I don't sign in on every visit.

### Application page

17. As a user, I want to see "Welcome to the application." after I sign in, so that I know I am in.
18. As a user, I want to see my name on the application page, so that I know which account I am using.
19. As a user, I want a sign-out button, so that I can end my session on a shared computer.
20. As a visitor, I want to be sent to the sign-in page when I open the application page, so that I know I need to sign in.
21. As a user, I want to be sent to the application page when I open the sign-in or sign-up page while signed in, so that I am not asked to sign in again.
22. As a user, I want to be sent to the sign-in page when my session has expired, so that I am not left on a page that no longer works.

### Keeping accounts safe

23. As a user, I want my password stored only as a slow, salted hash, so that a leaked database does not give anyone my password.
24. As a user, I want my session to be something a script on the page cannot read, so that a script injected into the page cannot steal it.
25. As a user, I want signing out to end my session on the server, so that a copied cookie stops working.
26. As a user, I want my session to end after 7 days, or after 1 day without activity, so that a forgotten browser does not stay signed in forever.
27. As a user, I want other websites to be unable to act as me or sign my browser in as someone else, so that visiting a malicious page cannot change my account.
28. As a user, I want password guessing against my email to be slowed down, so that a weak password is not found in minutes.
29. As a user, I want my password, my email and my cookie kept out of the logs, so that people who read logs cannot use them.

### Running and changing the app

30. As a developer, I want every API route to need a session unless it is marked public, so that a new route is never open by accident.
31. As a developer, I want the field rules written once and used by the form, the API and the API documentation, so that they cannot drift apart.
32. As a developer, I want every error to have the same body with a stable code, so that the web app can react to the code and not to wording.
33. As a developer, I want interactive API documentation generated from the code, so that I can try the endpoints without reading the source.
34. As a developer, I want one structured log line per request with a request id, so that I can follow one request from the response back to the log.
35. As a developer, I want the API to refuse to start with missing or invalid configuration, so that a bad deploy fails at once and not on the first request.
36. As a developer, I want health endpoints that say whether the process is alive and whether the database is reachable, so that an orchestrator can restart or hold traffic.
37. As a developer, I want the API to finish in-flight requests on shutdown, so that a deploy does not drop requests.
38. As a developer, I want to start the database, the API and the web app with one command, so that anyone can run the project.
39. As a developer, I want format, lint, type check, tests and build to run on every push, so that a broken change is caught before it is merged.

## Implementation Decisions

### Shape

- Three workspaces: a shared package with the schemas, the API, and the web app. The decisions behind this are in `docs/adr/`.
- The API has a users module (the only code that touches user documents and the only place a password hash is visible), an auth module (credentials, the three auth routes, the session provider and the session store), a health module, and cross-cutting pieces for configuration, errors and logging.
- The web app has three routes, a small API client, one "current user" query, and two forms.

### Field rules

Written once in the shared package.

| Field               | Rule                                                                                                                                                                                                                    |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Email               | Trimmed, lowercased, a valid address, at most 254 characters                                                                                                                                                            |
| Name                | Trimmed, 3 to 100 characters                                                                                                                                                                                            |
| Password on sign up | 8 to 128 characters, with at least one letter, one number and one special character. Letters and numbers in any script count. A special character is anything that is not a letter, a number or whitespace. Not trimmed |
| Password on sign in | Any non-empty string up to 128 characters, so a password set under older rules still works                                                                                                                              |
| Confirm password    | Must equal the password. Checked by the sign-up form only and never sent to the API                                                                                                                                     |

Lengths are counted the way JavaScript counts string length. A valid email is whatever Zod's email format accepts. The email and the name are stored as normalised, so the unique index on the email is a plain index on the lowercased value. Unknown fields in a request body are ignored without an error.

### API contract

The auth, user and documentation routes are under `/api`. The two health routes are not: they are for the container runtime, are served on the API's own port and keep the health library's body. Request bodies are JSON, at most 10 kB.

| Route                     | Access    | Success                                     | Failures                                           |
| ------------------------- | --------- | ------------------------------------------- | -------------------------------------------------- |
| `POST /api/auth/sign-up`  | Public    | `201` with the user, and the session cookie | `400 validation_failed`, `409 email_taken`         |
| `POST /api/auth/sign-in`  | Public    | `200` with the user, and the session cookie | `400 validation_failed`, `401 invalid_credentials` |
| `POST /api/auth/sign-out` | Public    | `204`, and the cookie is cleared            | `401 missing_credentials`                          |
| `GET /api/users/me`       | Protected | `200` with the user                         | `401 missing_credentials`                          |
| `GET /api/docs`           | Public    | `200` when the documentation is on          | `404 not_found` when it is off                     |
| `GET /health/live`        | Public    | `200`                                       |                                                    |
| `GET /health/ready`       | Public    | `200` when MongoDB answers                  | `503` with the health report                       |

Every `/api` route can also answer `429 rate_limited`, and every `POST` can answer `403 forbidden` to a request from another site. Both are described below.

Sign out is public so that the guard lets the request through and the handler can answer for itself. It answers `401` when the request carries no live session: no cookie, an unknown one or an expired one. Signing out twice therefore gives `204`, then `401`, and the web app treats both as signed out.

The user in a response is `{ id, email, name, createdAt }`. The password hash never leaves the users module.

Every error has NestJS's standard body, always with an `errorCode`, the framework's field for a stable code that clients branch on:

```json
{
    "statusCode": 400,
    "error": "Bad Request",
    "message": "Validation failed",
    "errorCode": "validation_failed",
    "issues": [{ "path": "password", "message": "Add at least one number" }]
}
```

`issues` is present only for validation errors, one entry per broken rule. The codes the API sets itself are `validation_failed`, `invalid_credentials` and `email_taken`. `missing_credentials` (no live session) is the authentication package's own. An error with no code of its own gets the name of its status: `not_found`, `forbidden`, `bad_request` for a body that is not JSON, `payload_too_large` for one over the limit. Two statuses get a clearer name: `429` is `rate_limited` and `500` is `internal_error`. An unexpected error answers `500 internal_error` with no detail; the detail goes to the log.

### Accounts and passwords

- A taken email is detected by the unique index on the email, not by looking the email up first, so two sign-ups racing for one email cannot both succeed. The API waits for that index to exist before it accepts requests.
- Passwords are hashed with scrypt through the authentication package's hasher, at its default cost (N = 2^17, r = 8, p = 1, about 128 MiB of memory for each hash). The hasher normalises a password to Unicode NFKC first, so the same password typed on another keyboard still matches.
- Sign in checks the password even when the email is unknown, against a dummy hash, so both failures take the same time and give the same answer.
- Sign up does reveal that an email has an account, through `email_taken`. This is accepted: hiding it means answering every sign up the same way and emailing the owner, and email is out of scope. The sign-up rate limit slows bulk probing.

### Sessions

- The cookie holds a random token. The database stores only its SHA-256, so a leaked sessions collection cannot be replayed.
- The cookie is `__Host-sid`: `HttpOnly`, `SameSite=Lax`, `Secure`, `Path=/`, with a `Max-Age` of 7 days. One environment variable turns `Secure` off for a demo served over plain HTTP; the cookie is then named `sid`, because browsers refuse the `__Host-` prefix without `Secure`, and the API logs a warning at startup.
- A session ends 7 days after sign in, or after 1 day without a request that carries it, whichever comes first. Activity is written to the database at most once a minute per session.
- Signing in or signing up deletes the session named by the cookie the browser sent, if any. Sessions in other browsers are left alone.
- Sessions are documents in MongoDB. Whether a session is live is decided on every request, from its expiry, its last activity and the API's own clock. A TTL index on the expiry only deletes documents that are already dead.
- The session store implements the authentication package's contract. Recording activity and deleting a session are each a single conditional write, so a request racing a sign-out cannot bring a session back.
- The user is loaded on every protected request, so an account removed from the database loses access on its next request.

### Cross-site requests

- The web app and the API share one origin, so there is no CORS.
- A `POST`, `PUT`, `PATCH` or `DELETE` that a browser sends from another origin is refused with `403 forbidden` before any handler runs, on every route, public ones included. This is NestJS's built-in check, `app.enableCsrfProtection()`. The authentication package also ignores the session cookie on such a request, as a second line.
- The origin is judged from `Sec-Fetch-Site`. Browsers send it only to HTTPS sites and to localhost, so without it the `Origin` header is compared with the `Host` header the API receives. The dev server and the web server therefore pass `Host` on as the browser sent it. A client that sends neither header, such as curl, is not a browser and is let through.
- This is what stops another site from signing a browser in to an attacker's account, as well as from acting as the signed-in user.

### Rate limits

- Every route: 100 requests a minute per IP address, counted for each route on its own.
- Sign in: 5 attempts per 15 minutes per email and IP address together, and 30 per 15 minutes per IP address.
- Sign up: 10 per 15 minutes per IP address.
- Every request to a route counts, successful or not, in fixed windows. The email in the key is the normalised one.
- A refused request gets `429 rate_limited` with a `Retry-After` header in whole seconds, whichever limit was hit. The web app turns it into "try again in N minutes".
- The client address is the connection's, or the one a trusted proxy forwards. How many proxies to trust is configuration: none in development, one behind the web server in Docker.
- The health routes are not rate limited.
- Counters live in the API's memory, which is correct for one instance only.

### Logging

- One JSON line per request: request id, method, route, status, duration, the user id when signed in, and the auth outcome when there is one (for example sign in with invalid credentials).
- Never logged: passwords, cookies, session tokens, emails, request bodies.
- The request id is returned in the `X-Request-Id` response header. An incoming `X-Request-Id` is reused when it is 1 to 64 letters, digits, dots, underscores or hyphens, and replaced otherwise.

### Configuration

- Read from the environment and validated at startup: the MongoDB connection string, the port, the environment name, whether the cookie is `Secure`, whether the API documentation is served, and how many proxies to trust.
- An example file lists every variable.

### API documentation

- Swagger UI at `/api/docs`, with request and response schemas generated from the shared Zod schemas.
- Served when an environment variable says so: on in development and in the Docker demo, off by default in production.

### Web app

- Routes: `/sign-up`, `/sign-in` and `/` (the application page).
- The current user comes from `GET /api/users/me`, cached by the query library. Nothing about the session is stored in JavaScript.
- Sign up and sign in put the user they return into that cache. Sign out empties it and goes to `/sign-in`, on `204` and on `401` alike. The current user is fetched again when the window regains focus, which is how an expired session is noticed.
- Only a `401` from the current-user request means "visitor". Any other failure shows an error with a retry, not the sign-in page.
- Route guards run before a page renders: `/` needs a user, and the two auth pages need a visitor.
- Forms validate with the shared schemas on blur and on submit. Server errors are mapped by `errorCode`: `email_taken` on the email field, `invalid_credentials` and `rate_limited` above the form, `issues` on their fields. A `401 missing_credentials` on any other request sends the user to the sign-in page.
- Black-only theme (`#000` background), Geist as the font, described in `DESIGN.md` at the repository root before the pages are built.
- Forms are usable with a keyboard and a screen reader: labels, error text tied to its field, focus moved to the first invalid field.

### Operations

- Compose file with MongoDB, the API and the web app. The web server serves the built app and proxies `/api`. The health routes are for the container runtime and are not exposed through the web server.
- The API image runs as a non-root user and shuts down gracefully on `SIGTERM`.
- Continuous integration runs build, format check, lint, type check and every test suite.

## Testing Decisions

A good test here goes through a public interface and asserts what a caller can observe: a parsed value, an HTTP response, a rendered page. It does not reach into the database or mock a module of this project, with one exception: a storage check reads the stored user and session after a sign up and asserts that neither the password nor the cookie's token appears in them. Expected values come from this spec, not from the code.

Seams, highest first:

1. **The whole stack through a browser.** One journey: sign up, see the application page, sign out, sign in again. Plus the redirects for a visitor and for a signed-in user. Catches wiring between the web app, the proxy, the API and MongoDB. Does not cover every error case.
2. **The API over HTTP, against a real MongoDB.** Every route in the contract table and every failure listed there, plus cookie attributes, the cross-site refusal, session expiry and the rate limits. Also: two simultaneous sign-ups for one email give exactly one `201` and one `409`, and a cookie copied before sign-out gets `401` after it. This is where most of the behaviour is pinned down. The tests build the application with the same setup function `main.ts` calls, each test starts its own application so in-memory counters start at zero, and the 15-minute, 1-day and 7-day marks are crossed by moving the clock, never by waiting.
3. **The session store, through the authentication package's contract suite**, with its concurrency cases on. Catches a store that reads and then writes where one conditional write is needed.
4. **The shared schemas, through their parse functions.** Every row of the field rules table, with boundary values.
5. **The two forms as rendered components**, with the network replaced at the HTTP boundary. Field errors, the password checklist, the mapping of server error codes, and the disabled state while submitting.

Prior art: the end-to-end test the Nest CLI generated in the API (a real Nest application driven by Supertest) and the schema tests in the shared package.

Password hashing runs at a cheap cost in tests, as the package's documentation recommends, so the suites stay fast.

## Alternatives Considered

- **JWTs assembled by hand, or an auth framework.** Rejected in `docs/adr/0001-server-side-sessions-not-jwts.md`.
- **class-validator DTOs on the API and a separate schema in the web app.** Rejected in `docs/adr/0002-one-set-of-zod-schemas.md`.
- **The API on its own origin, with CORS.** Rejected in `docs/adr/0003-one-origin-for-web-and-api.md`.
- **Rate limit counters in MongoDB or Redis.** Not needed for one instance. The cost is that counters reset when the API restarts.
- **A limit on sign-in attempts per email from any address.** It would stop guessing that is spread over many addresses, and it would also let anyone keep a user from signing in by failing on purpose. Without a way to unlock an account by email, that trade is not worth it yet.

## Risks and Limits

- The session store is written against the authentication package's contract. The package version is pinned, and the contract tests are what would catch a change on upgrade.
- A password hash is slow and memory-hungry on purpose, so sign up and sign in are the cheapest way to load the API. The limits per IP address are the only brake.
- Sign-in guessing is limited per IP address. Guesses for one email spread over many addresses are slowed only by those limits.
- Sign up confirms which emails have accounts. The sign-up limit is the only brake.
- There is no email verification, so anyone can sign up with an address they do not own.
- Rate limit counters live in one process: a second instance would double every limit.

## Out of Scope

- Email verification, password reset and changing a password.
- Two-factor authentication, passkeys, social sign-in and magic links.
- Editing or deleting an account, and a page that lists a user's sessions.
- Roles and permissions.
- Rate limit counters shared between instances.
- Hosting and deployment.
- A light theme and translations.

## Further Notes

- Security choices follow the OWASP cheat sheets for authentication, session management and password storage.
- Email verification is the first thing to add before real users: until then anyone can sign up with an address they do not own.
