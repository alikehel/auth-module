# Server-side sessions, not JWTs

Being signed in is a server-side **Session** stored in MongoDB and referenced by a random token in an `HttpOnly` cookie, built on Nest's first-party `@nestjs/authentication` package. Most NestJS tutorials assemble `@nestjs/jwt`, Passport and bcrypt by hand and hand the browser a JWT. We did not: a session can be ended on the server the moment a user signs out, no script in the page can read the credential, and the package already handles what hand-built auth tends to get wrong (password checks that take the same time for unknown emails, session fixation, sign-in forged from another site).

## Considered Options

- **A JWT assembled by hand with `@nestjs/jwt` and Passport.** Stateless, so no lookup per request. Dropped because a signed-out token stays valid until it expires unless the server keeps a list of them anyway, and one browser app on one origin gains nothing from being stateless.
- **Better Auth or another auth framework.** Dropped because authentication is what this project is about, and NestJS now ships its own package for it.

## Consequences

- Every protected request reads the session, then the user, from MongoDB, and at most once a minute writes the session's last activity.
- The package ships stores for SQL only, so its session store contract is implemented here on Mongoose and checked with the package's own contract tests, races included.
- A client that cannot hold cookies, such as a mobile app, would need the package's bearer-token mode added next to the cookie.
