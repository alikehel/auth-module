# 17: Email verification (only if time allows)

**What to build:** A new **User** gets an email with a link that proves they own the address. Until then the **Application page** asks them to confirm it.

**Blocked by:** 06, 11

**Status:** needs-human

- [ ] Sign up sends the email through the mail module; a local mail catcher in Docker shows it
- [ ] The link opens a page that posts the token; it works once, for 24 hours
- [ ] The email token store passes the authentication package's contract tests
- [ ] A signed-in user can ask for the link again
