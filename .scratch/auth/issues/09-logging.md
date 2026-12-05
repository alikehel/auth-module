# 09: One log line per request

**What to build:** Each request produces one structured line that says what happened and to whom, and a request can be followed by its id.

**Blocked by:** 02

**Status:** ready-for-agent

- [ ] Each line has the request id, method, route, status and duration, plus the user id when signed in and the auth outcome when there is one
- [ ] A test proves no password, cookie, token or email appears in the output for sign up and sign in
- [ ] The request id is in a response header, and a well-formed incoming one is reused
- [ ] Unexpected errors are logged with their stack
