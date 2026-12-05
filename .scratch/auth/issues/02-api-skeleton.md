# 02: The API starts, reaches MongoDB and answers in one error shape

**What to build:** The API refuses to start on bad configuration, connects to MongoDB, reports its health, serves everything else under `/api`, and answers every error with the standard body and an `errorCode`. The web dev server forwards `/api` to it.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Missing or invalid configuration stops the process at startup with a message naming the variable
- [ ] `GET /health/live` answers 200; `GET /health/ready` answers 200 with MongoDB up and 503 with it down
- [ ] An unknown route answers `404 not_found` and an unexpected error answers `500 internal_error` with no detail
- [ ] A request to `/api` on the web dev server reaches the API
- [ ] An example environment file lists every variable
