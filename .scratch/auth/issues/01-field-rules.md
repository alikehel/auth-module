# 01: The field rules, written once

**What to build:** The rules for a valid email, name and password exist in one place that both the API and the web app can import, with a checklist of the password rules for the form.

**Blocked by:** None (can start immediately)

**Status:** done

- [x] Every row of the spec's field rules table is covered by a test with boundary values
- [x] The email comes out trimmed and lowercased, the name trimmed, the password untouched
- [x] Every broken password rule is reported, not only the first
- [x] The checklist data and the schema agree on which rules a password meets
