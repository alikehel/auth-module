<!--VITE PLUS START-->

# Using Vite+, the Unified Toolchain for the Web

This project is using Vite+, a unified toolchain built on top of Vite, Rolldown, Vitest, tsdown, Oxlint, Oxfmt, and Vite Task. Vite+ wraps runtime management, package management, and frontend tooling in a single global CLI called `vp`. Vite+ is distinct from Vite, and it invokes Vite through `vp dev` and `vp build`. Run `vp help` to print a list of commands and `vp <command> --help` for information about a specific command.

Docs are local at `node_modules/vite-plus/docs` or online at https://viteplus.dev/guide/.

## Built-in Commands vs Scripts

`vp <name>` runs a built-in command. `vp run <name>` runs a `package.json` script or a `vite.config.ts` task. Scripts cannot overwrite built-ins, so `vp dev` and `vp run dev` may do different things. Check `package.json` and `vite.config.ts` first, and run `vp run <name>` when the project defines a script or task with that name.

## Tool Versions

Run `vp toolchain` to show versions and relationships in the active Vite+
release. Add a tool name to select part of the graph. For example, run
`vp toolchain vite`. Use `--global` to ignore the local `vite-plus` package. Use
`vp why <package>` to show the package-manager dependency graph.

## Review Checklist

- [ ] Run `vp install` after pulling remote changes and before getting started.
- [ ] Run `vp check` and `vp test` to format, lint, type check and test changes.
- [ ] Check if there are `vite.config.ts` tasks or `package.json` scripts necessary for validation, run via `vp run <script>`.
- [ ] If setup, runtime, or package-manager behavior looks wrong, run `vp env doctor` and include its output when asking for help.

<!--VITE PLUS END-->

## Agent skills

Skills live in `.claude/skills/` and are pinned in `skills-lock.json`.

### Issue tracker

Specs and tickets are markdown files in this repo: the auth spec is `docs/specs/auth.md` and its tickets are in `docs/tickets/auth/`. See `docs/agents/issue-tracker.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.

## Conventions

- 4-space indentation everywhere (enforced by `vp fmt`).
- Commits are short, imperative Conventional Commits, one step per commit.
- Scaffold with the official CLIs (`vp create`, `nest new`, `shadcn`), then write the logic.
- Check the current docs of a library before using it. NestJS: https://docs.nestjs.com/llms.txt
- Layout, API: one folder per feature in `src/modules/`. Its module, controller and service sit at the feature's root, and every other file goes in a folder named after its kind (`schemas/`, `providers/`, `stores/`). Everything app-wide is in `src/common/`, one folder per concern.
- Layout, web: each feature in `src/features/<name>/`, with `api/` for its server calls and `components/` for its components. Code any feature can use goes in `src/components/`, `src/hooks/` or `src/lib/`.
- A folder holds files or folders, never both. The exceptions: the repo and package roots (their config files), each `src/` root (its entry files), and a feature's root in `apps/api/src/modules/` (its module, controller and service).
- File names are kebab-case. API files use Nest's `name.type.ts` (`*.module.ts`, `*.controller.ts`, `*.service.ts`, `*.guard.ts`, `*.middleware.ts`, `*.filter.ts`, `*.schema.ts`); plain helpers keep plain names.
- Tests are `*.spec.ts(x)` next to the code they test. Tests that start the whole API are `*.e2e-spec.ts` in `apps/api/test/`, laid out like `src/` with helpers in `test/support/`, and the browser tests are in `apps/e2e`.
- Constants: UPPER_SNAKE for plain values and regexes, camelCase for objects and arrays.
- Imports: in the web app, `./` within a folder and `@/` across folders. The API's relative imports end in `.js`.
