# 04: Sign up and land on the application page

**What to build:** A **Visitor** fills the sign-up form, becomes a **User**, is signed in, and lands on the **Application page**, which shows the welcome message and their name.

**Blocked by:** 01, 02, 03

**Status:** ready-for-agent

- [ ] `POST /api/auth/sign-up` creates the user, sets the session cookie and returns the user without a password hash
- [ ] A taken email answers `409 email_taken`, also when two requests race; invalid input answers `400 validation_failed` with `issues`
- [ ] `GET /api/users/me` returns the user with a session and `401 missing_credentials` without one
- [ ] The session store passes the authentication package's contract tests, concurrency cases included
- [ ] The form shows field errors, the password checklist, the confirm field and the show or hide button, and blocks a double submit
- [ ] The application page shows "Welcome to the application." and the user's name
- [ ] The stored user and session hold neither the password nor the cookie's token
