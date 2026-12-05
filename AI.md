# How AI was used

I built this with Claude Code as a pair. I made the decisions and reviewed each step; the agent ran the generators and wrote the code, the tests and the docs.

## The workflow

One loop for the whole project, and each stage left a file in the repo:

1. Grill: before any code, the agent asked me about each open decision, one question at a time (sessions or tokens, where validation lives, how errors look, what the forms do). My answers became [GLOSSARY.md](GLOSSARY.md) and the records in [docs/adr](docs/adr).
2. Spec: [docs/specs/auth.md](docs/specs/auth.md), with user stories, the API contract, the security rules and the test plan.
3. Review: a second agent with a fresh context read the spec and looked for gaps. I went through what it found, one by one.
4. Tickets: small vertical slices with acceptance criteria, in [docs/tickets/auth](docs/tickets/auth).
5. Build: one ticket at a time, test first.
6. Review and retro: two fresh agents reviewed the finished code. What they found is below.

The loop comes from Matt Pocock's agent skills. The agent also had skills for NestJS, MongoDB, shadcn/ui, logging and Playwright, all in [.claude/skills](.claude/skills).

## What was AI-assisted

The agent typed almost all of the code. I had it start each part with the official generator (Vite+, the Nest CLI, the TanStack CLI, the shadcn CLI) and write only what the generators leave out. After that it wrote the API, the web app, the tests, the Docker setup and the CI workflow against the spec and the tickets. It also drafted the documents from my answers (glossary, decision records, spec, design rules, README, and a first draft of this file), and I edited them.

## Prompts and rules that worked

- "If any stuff I choose is not tested with Nest or not in the docs, let's not do it at all." The agent had to open the current docs for every library and show me where a feature was documented before using it. So the project uses Nest's own auth package, its built-in cross-site check and its built-in security headers, and there's very little custom security code.
- "Prefer scaffolding commands over the AI writing code for itself." A generator's output is current and known to work, and the agent invented fewer config files. Each generator run got its own commit.
- "Commit as you go", one step per commit. Every commit had to build and pass its tests, and I could read each one.
- Being questioned before any code. One decision at a time, each with a recommendation, was quicker than writing a long brief, and it raised questions I hadn't thought of: what a taken email should answer, and whether signing up should also sign you in.
- A reviewer with no context. The second agent only saw the spec and still caught things the first agent and I had both missed.
- Tests first, then breaking the code on purpose to see the test fail. A few tests turned out to pass against wrong code.
- Installing the Playwright best practices skill and asking the agent to apply it. It split the browser tests by feature and signed up one shared account instead of one per test.

## What was corrected

- The final review ran two fresh agents over everything, one against the spec and one against the repo's standards. The spec reviewer worked out that a 128-character password made of characters that grow when normalised passes the schema and is then refused by the hasher, so sign up answered 500. A test confirmed it, and it's a 400 with a field error now.
- The same review found the rate limits hard-coded, though a ticket said they must be settings; the browser tests kept hitting the sign-up limit on repeated runs. They come from the environment now.
- The standards reviewer found "create account" and `register` where the glossary says "sign up", plus spacing and type sizes that didn't match DESIGN.md.
- The tests passed but `nest build` failed: a types-only package was missing from the API's dependencies, and the test runner strips type imports, so it never noticed. Since then the production build runs in every check.
- The API's `test` script only ran the unit tests, so the full check was green without the end-to-end tests. Fixed.
- Logging missed requests refused by the cross-site check, because that check runs before the logging middleware. A test showed it, and the error filter writes those events itself now.
- Smaller ones: the agent guessed wrong about how to read log events in tests and switched to the documented drain option after reading the library's source; removing a devtools package left its plugin in the Vite config and broke the build; and a dependency of the docs page wanted to run an analytics script at install time, which the workspace config now refuses by name.

## What I decided differently from the AI

- The reviewing agent wanted a limit on sign-in attempts per email from any address and called its absence a blocker. I kept the limits I'd chosen (per email and address, and per address). A per-email limit lets anyone who knows an address lock its owner out, and without a way to unlock the account that's worse. It's in the README under what comes next.
- Normalising passwords in the shared schema: the reviewer suggested it, but the auth package's hasher already does it, so I left the schema alone.
- Helmet was in the first plan. Nest 12 ships the same headers behind one call, so I used that instead.
- The agent asked if a second password input was worth having next to the show button. I wanted both; the second one stays in the browser and is never sent.
- It offered to cut some of the extras to save time. I kept all of them: logging, API docs, Docker, the browser journey and CI.
- I moved the browser tests into `apps/e2e`, though the agent said to keep the ten of them in the web app. They test the whole stack through the Docker images.
- The agent kept Nest's default layout: feature modules at the top of `src` and providers next to their module. I wanted features and app-wide code apart (`src/modules`, `src/common`), only the module, controller and service at a feature's root, and no folder that mixes files with subfolders. It moved everything to match and wrote the rules into AGENTS.md.

## Takeaway

The agent is fast and doesn't doubt itself. What helped was anything that forced a check: the docs rule, fresh reviewers, tests first, and running the real build and the containers, not just the unit tests.
