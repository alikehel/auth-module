# 07: Refuse writes from other sites, set security headers, shut down cleanly

**What to build:** A page on another origin cannot sign a browser in, sign it out or act as its user, responses carry the usual security headers, and the API finishes in-flight requests on `SIGTERM`.

**Blocked by:** 04

**Status:** ready-for-agent

- [ ] A `POST` with a cross-site `Origin` or `Sec-Fetch-Site` answers `403 forbidden` on public and protected routes
- [ ] A `POST` with neither header (curl) is let through
- [ ] Responses carry the security headers and do not reveal the framework
- [ ] The process exits cleanly on `SIGTERM` and closes the MongoDB connection
