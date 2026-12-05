# 10: API documentation from the schemas

**What to build:** A developer can open Swagger UI and try every endpoint, and the request and response shapes there come from the shared schemas.

**Blocked by:** 06

**Status:** ready-for-agent

- [ ] `/api/docs` lists every route with its request body, responses and error codes
- [ ] The field limits shown come from the shared schemas, not a second copy
- [ ] It is served only when the environment variable says so
