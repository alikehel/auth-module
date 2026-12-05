# 05: Sign out, and visitors are sent to sign in

**What to build:** A **User** ends their **Session** with one button and lands on the sign-in page. A **Visitor** who opens the **Application page** is sent there too.

**Blocked by:** 04

**Status:** ready-for-agent

- [ ] `POST /api/auth/sign-out` answers 204, clears the cookie and deletes the session; a second call answers 401
- [ ] After signing out, the old cookie no longer works on `GET /api/users/me`
- [ ] Opening `/` as a visitor shows the sign-in page
