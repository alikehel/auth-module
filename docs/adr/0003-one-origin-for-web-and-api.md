# The web app and the API share one origin

The browser only ever talks to the web app's origin: the dev server and the production web server both forward `/api` to the API. Serving the two from different origins is the more common setup, and it would need CORS with credentials, a `SameSite=None` cookie and a list of trusted origins to keep in sync. With one origin the session cookie can be `SameSite=Lax` with the `__Host-` prefix, and a request from any other site is refused without a list of origins to maintain.

## Consequences

- Whatever serves the web app in production must also proxy `/api`, and must pass the `Host` header on unchanged: the API compares it with `Origin` to tell a cross-site request apart.
- The API is not directly reachable by a browser app on another origin. Adding one means listing its origin as trusted.
