# 08: Slow down guessing

**What to build:** Repeated sign-in attempts against one email, and floods from one address, are refused for a while, and the form says how long to wait.

**Blocked by:** 06

**Status:** ready-for-agent

- [ ] The sixth sign-in attempt for one email from one address within 15 minutes answers `429 rate_limited` with `Retry-After`
- [ ] Sign up and every other route have the limits in the spec; the health routes have none
- [ ] The forms show a wait message built from `Retry-After`
- [ ] The limits are configuration, so the test suites are not throttled by accident
- [ ] A `429` carries `Retry-After` in whole seconds, whichever limit was hit
