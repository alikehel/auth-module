# 06: Sign in

**What to build:** A **User** signs in with their **Credentials** and lands on the **Application page**. A wrong email and a wrong password look the same.

**Blocked by:** 04, 05

**Status:** ready-for-agent

- [ ] `POST /api/auth/sign-in` answers 200 with the user and the session cookie
- [ ] An unknown email and a wrong password both answer `401 invalid_credentials` with the same message
- [ ] Signing in replaces the session the browser had
- [ ] A signed-in user who opens `/sign-in` or `/sign-up` is sent to `/`
- [ ] The two forms link to each other
- [ ] A session stops working 7 days after sign in, and after 1 day without a request
