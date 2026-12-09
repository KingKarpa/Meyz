# AGENTS.md

Guidance for AI agents and contributors working on this repository. Read this first in every session.

## Project summary

**Meyz** is a personal, **local-first desktop app** for tracking recurring habits with goals, history, charts and widgets. It is a **modular monolith**: each habit area is a feature module. The first module is **`reading`** (books, reading sessions, reading goals). More modules (gym, study, calendar, finances) may come later.

- **Stack:** Tauri 2 · React + TypeScript · Vite · Tailwind CSS + shadcn/ui · TanStack Query · SQLite via `tauri-plugin-sql` · Vitest + React Testing Library · Rust only when justified.
- **Data:** a local SQLite file is the single source of truth. No HTTP backend, no Docker, works offline.
- **Targets:** Linux / WSL2 for now (development and first builds). Windows executable is planned (see backlog).
- **UI language:** English for now; a language switch is planned (see backlog).
- **Package manager:** pnpm.

## Where things are

| Need | Read |
|---|---|
| Docs index and conventions | [docs/README.md](docs/README.md) |
| Architecture (stack, layers, boundaries) | [docs/architecture/overview.md](docs/architecture/overview.md) |
| Business rules of the reading module | [docs/domain/reading.md](docs/domain/reading.md) |
| Current deliverable: what / how / checklist | [docs/specs/001-reading-module/](docs/specs/001-reading-module/) (`spec.md`, `plan.md`, `tasks.md`) |
| Decisions and their rationale (ADRs) | [docs/decisions/](docs/decisions/) |
| Git workflow, commits, PRs, releases | [docs/guides/contributing.md](docs/guides/contributing.md) |
| Deferred work | [docs/backlog.md](docs/backlog.md) |

Before starting work, check `tasks.md` of the active spec to see which task is next. After finishing a task, tick its checkbox in the same change. In Claude Code, `/start-task [task-id]` runs this whole workflow ([.claude/skills/start-task/SKILL.md](.claude/skills/start-task/SKILL.md)).

## Architecture rules

- Feature modules live in `src/modules/<module>/` with `domain/`, `application/`, `infrastructure/`, `presentation/`. Create a layer only when it has a real purpose.
- **Dependency rule:** `domain` depends on nothing (no React, Tauri, SQL). `application` depends on `domain` ports. `infrastructure` implements ports. `presentation` calls use cases through hooks.
- **Business rules never live in React components.** Components never run SQL or call `invoke()` directly; they go through use cases and adapters.
- Dependencies are wired manually in `src/app/composition-root.ts` (no DI container).
- Repositories are shaped by use cases, not generic CRUD. Read-only queries for charts/reports may use dedicated SQL projections.
- Prefer existing Tauri plugins; add Rust commands only for justified native work, as thin adapters with least-privilege capabilities. Never duplicate domain logic in Rust.
- Derived values (current page, progress, streaks, goal progress) are computed, never stored.
- Dates: local calendar dates as `YYYY-MM-DD` strings; audit timestamps as ISO-8601 UTC; weeks start on Monday.
- **Presentation:** use only semantic design tokens (CSS variables), never raw colors/fonts in components. Use `<AppIcon name="..." />`, never import `lucide-react` outside `src/shared/ui/icons/`.
- **UI reuse** (see [docs/architecture/ui/component-reuse.md](docs/architecture/ui/component-reuse.md)):
  - Repeated UI behavior goes to `src/shared/ui/patterns/` (components) or `src/shared/ui/hooks/` (logic only). Modules only provide the content.
  - `src/shared/` never imports from `src/modules/`. Modules never import from each other; shared needs move up to `shared/`.
  - Extract on the **third occurrence** (rule of three), unless the reuse is already concrete and known.
- Do not add layers, services, abstractions or dependencies without a concrete need. Start small.
- In Claude Code, the `architecture-reviewer` subagent ([.claude/agents/architecture-reviewer.md](.claude/agents/architecture-reviewer.md)) checks a change against these rules; run it before opening a PR.

## Portability rules

Development runs on Linux/WSL2, but the app must also build for Windows. Keep code cross-platform from the start:

- **Paths:** never hardcode or hand-build file paths (`/home/...`, `"dir/" + name`). Use Tauri path APIs (`appDataDir()`, `join()`, etc.).
- **File names:** treat them as case-insensitive. Never have two files differing only by case (`Book.ts` / `book.ts`), and import using the exact file name.
- **No OS-specific commands or tools** from the app (`ls`, `cp`, shell scripts). Use Tauri plugins or Rust standard library APIs.
- **Rust:** isolate OS-specific code with `#[cfg(target_os = "...")]`, only when justified.
- **Line endings:** LF everywhere, enforced by `.gitattributes` (`* text=auto eol=lf`). Do not commit CRLF files.
- **Scripts in `package.json`** must work on both Linux and Windows shells (no `rm -rf`, `export VAR=`; use cross-platform tools if needed).

## Testing rules

Full guide: [docs/guides/testing.md](docs/guides/testing.md).

- **Behavior and tests come before code.** Domain, use cases and UI components are test-first (red → green → refactor). Persistence: migrations and ports first, then integration tests, then repository implementations. In test-first tasks, commit the failing tests before the implementation.
- **Every bug fix starts with a regression test** that fails without the fix and passes with it. Name or describe it so the bug is recognizable.
- **Acceptance criteria are traceable:** each automated criterion in a spec (`AC-<spec>-<nn>`) is referenced at the start of a test name (`it("AC-001-11: ...")`); tasks list the criteria they cover (`_Covers: ..._`). `pnpm verify:spec` enforces it.
- **Coverage thresholds:** global 80%; domain 95% (branches 90%); application 90% (branches 85%); shared utils 90% (branches 85%). Do not lower them without a documented reason.
- Every domain rule, calculation and use case has unit tests (Vitest, in-memory fakes, fixed clock).
- Repositories and migrations have integration tests against real SQLite (same migration files as the app).
- Components with logic or forms have React Testing Library tests.
- Rust code has `cargo test` coverage.
- Unit tests sit next to the code (`Book.test.ts` beside `Book.ts`); integration tests and test helpers live in `tests/`.
- Never weaken, skip or delete a failing test to make a change pass. Fix the cause or explain why the test is wrong.

## Database rules

- Schema changes only through new, numbered migrations in `src-tauri/migrations/`. **Never edit a migration that has already been applied.** In Claude Code, the `protect-migrations` hook ([.claude/hooks/protect-migrations.mjs](.claude/hooks/protect-migrations.mjs)) blocks edits to any migration already on `main`, and `/new-migration <description> [scope]` creates the next migration with its registration, tests and docs ([.claude/skills/new-migration/SKILL.md](.claude/skills/new-migration/SKILL.md)).
- Use `?` positional placeholders in SQL.
- Development, production and test databases are separate (`meyz.dev.db`, `meyz.db`, `:memory:`).

## Workflow and conventions

- **Language:** code, identifiers, comments, commit messages and documentation in **English**.
- **Git workflow** (full details in [docs/guides/contributing.md](docs/guides/contributing.md)):
  - Trunk-based: `main` is the only long-lived branch and must always pass CI and run.
  - Every change goes through a pull request from a short-lived branch: `<type>/<task>-<short-description>` (e.g. `feat/3.1-book-entity`).
  - **One task = one branch = one PR**, squash-merged; the PR title becomes the commit on `main`.
  - Commit and PR title format: `<emoji> <type>(<scope>): <subject>` (e.g. `✨ feat(reading): add Book entity`). Types and emojis are listed in `docs/guides/contributing.md`.
  - PR descriptions follow `.github/pull_request_template.md` (what, why, task, how tested, checklist).
  - Releases are manual for now, following the checklist in `docs/guides/contributing.md` (version bump in `package.json`, `Cargo.toml`, `tauri.conf.json`, changelog, tag, GitHub Release). Do not create tags or releases unless asked.
- Before considering work done, run: `pnpm lint && pnpm typecheck && pnpm test` (plus `cargo test` / `cargo clippy` when Rust changed).
- **Documentation is part of the change:** update the relevant file in `docs/` in the same commit when behavior, structure or decisions change. Record significant decisions as ADRs in `docs/decisions/`. Keep living docs (`docs/architecture/`, `docs/domain/`, `docs/guides/`) in sync with the code.
- If you notice something worth doing that is out of scope, add it to [docs/backlog.md](docs/backlog.md) instead of doing it or forgetting it.
- Never commit secrets or database files.
