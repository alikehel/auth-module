# 11: Run everything with one command

**What to build:** `docker compose up` starts MongoDB, the API and the web app, and the app works at one URL.

**Blocked by:** 06

**Status:** ready-for-agent

- [ ] The web container serves the built app and proxies `/api`
- [ ] The API image is multi-stage, runs as a non-root user and has a health check
- [ ] MongoDB is reachable only inside the compose network in this mode
- [ ] Sign up, sign in and sign out work in a browser against the composed stack
- [ ] The web server passes the `Host` header on unchanged, so the cross-site check still works
