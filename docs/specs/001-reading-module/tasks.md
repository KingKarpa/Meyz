# Tasks 001 — Reading Module

Atomic, ordered checklist for [spec 001](spec.md), implemented as described in [plan.md](plan.md).

**Rules** (see [../../guides/contributing.md](../../guides/contributing.md)):

- One task = one branch = one pull request, squash-merged into `main`. Branch: `<type>/<task>-<short-description>` (e.g. `feat/3.1-book-entity`).
- Tick the task's checkbox in the same pull request.
- **Behavior and tests before code** (see [../../guides/testing.md](../../guides/testing.md)): domain, use cases and UI are test-first; repositories get their integration tests after migrations and ports, before any implementation; bug fixes start with a failing regression test.
- `_Covers: AC-…_` lists the acceptance criteria ([spec.md](spec.md#acceptance-criteria)) a task delivers. When the task is ticked, each automated criterion must be referenced by a test (`pnpm verify:spec`).
- Green before merging: `pnpm lint && pnpm typecheck && pnpm test` (plus `pnpm test:coverage` and `pnpm verify:spec` once available, and `cargo clippy` / `cargo test` when Rust changed).
- Docs updated in the same pull request when behavior, structure or decisions change.
- Each phase ends with a **checkpoint** task (validation against the spec); the spec ends with the **acceptance review**.
- Task IDs are stable once a task is started: never renumber started tasks; append new tasks at the end of the phase.

### Phase 0 — Repository & documentation foundation
- [x] **0.1** `.gitignore` (node, Rust target, `*.db`, `.ai-jail`, `*.code-workspace`, `.claude/settings.local.json`), `.gitattributes` (`* text=auto eol=lf` + binary types such as `*.png`, `*.ico`, `*.icns`), `.editorconfig` (LF, UTF-8, final newline); delete the stray `*:Zone.Identifier` file. Minimal `README.md`: title `# Meyz`, right below it the quote block `> Become who you aspire to be.`, a one-line description and a link to `docs/`. (`LICENSE` MIT already exists from the GitHub initial commit.) Delivered as the first PR, `🎉 chore: bootstrap repository`, from branch `chore/0.1-bootstrap-repository`. *Done: clean `git status` after first commit.*
- [x] **0.2** Translate the original architecture spec to English; create `docs/README.md` (doc index) and `docs/backlog.md`.
- [x] **0.3** `docs/architecture/overview.md`: architecture adapted from the original spec (goal, stack, layers, dependency rule, TS↔Rust boundary, persistence, conventions, roadmap).
- [ ] **0.4** ADRs in `docs/decisions/` (`0000-template.md` + 0001 stack, 0002 book-centric reading module, 0003 local-date strings & week start, 0004 SqlDatabase port & placeholders, 0005 goals with validity ranges).
- [x] **0.5** `docs/domain/reading.md`: glossary, entities, invariants, derived calculations.
- [x] **0.6** `AGENTS.md` (project summary, rules, conventions) + `CLAUDE.md` importing it.
- [x] **0.7** Save the plan as `docs/specs/001-reading-module/` (`spec.md`, `plan.md`, `tasks.md`).
- [x] **0.8** `docs/guides/contributing.md`: trunk-based workflow, branch names, commit convention with emojis, PR checklist, release process.
- [x] **0.9** Local prerequisites: git identity (`user.name`, `user.email`), GitHub CLI (`gh`) installed and authenticated (`gh auth login`).
- [x] **0.10** Public GitHub repository `KingKarpa/Meyz` created by the owner (initial commit with MIT `LICENSE`), local `main` tracking `origin/main`; settings: squash merge only with PR title as default message, auto-delete head branches.
- [ ] **0.11** `.github/pull_request_template.md` (what, why, task, how tested, checklist).
- [x] **0.12** Reorganize `docs/` into `architecture/`, `decisions/`, `domain/`, `guides/`, `specs/` and update all references.
- [x] **0.13** Testing strategy: `docs/guides/testing.md` (test-first order per layer, acceptance-criteria traceability, coverage thresholds, checkpoints), numbered acceptance criteria in `spec.md`, rules in `AGENTS.md` and `docs/guides/contributing.md`.
- [ ] **0.14** PR workflow tooling: `/open-pr` skill (quick checks, automated checks, test-first order check, `architecture-reviewer` + `spec-reviewer` in parallel, at most two re-reviews, PR body, ask before push, `gh pr create`, never merge); `spec-reviewer` subagent (semantic review against spec, acceptance criteria and `docs/domain/`; traceability until `verify:spec` exists); shared severity scale (Must fix / Should fix / Question) and verdicts in `docs/guides/contributing.md`, used by both reviewers; `/start-task` no longer runs `architecture-reviewer` and, at the end, only **asks** whether to run `/open-pr`; `AGENTS.md` updated.
- [x] **0.15** Claude Code project tooling (created before the repository existed): `/start-task` and `/new-migration` skills, `architecture-reviewer` subagent, `protect-migrations` hook and `.claude/settings.json`.

### Phase 1 — Scaffold & tooling
- [ ] **1.1** Document the WSL2 toolchain in `docs/guides/development.md`: Tauri Linux system deps (WebKitGTK 4.1, etc.), Rust (rustup), pnpm (`npm install -g pnpm`; corepack is no longer bundled with Node ≥ 25), WSLg for the window. *Done: `rustc`, `cargo`, `pnpm` and `webkit2gtk-4.1` available.*
- [ ] **1.2** Scaffold with `pnpm create tauri-app` (React + TS + Vite) into repo root; product name `Meyz`, package name `meyz`, bundle identifier `com.meyz.desktop`, window title `Meyz`. *Done: `pnpm tauri dev` opens a window.*
- [ ] **1.3** Reorganize into `src/app/` (main.tsx, App.tsx); TS `strict` + `noUncheckedIndexedAccess`; `@/` path alias (tsconfig + vite).
- [ ] **1.4** ESLint (typescript-eslint, react-hooks, import boundaries rule: `domain` cannot import React/Tauri/infrastructure) + Prettier; scripts `lint`, `format`, `typecheck`.
- [ ] **1.5** Vitest + jsdom + React Testing Library + `@vitest/coverage-v8`; scripts `test`, `test:watch`, `test:coverage` with the thresholds from `docs/guides/testing.md` (global 80%; domain 95/90; application 90/85; shared utils 90/85); one smoke test.
- [ ] **1.6** Tailwind CSS + shadcn/ui init (config only, no components yet).
- [ ] **1.7** TanStack Query `QueryClientProvider` in `src/app/providers/`.
- [ ] **1.8** `scripts/verify-spec.mjs` + `pnpm verify:spec` (cross-platform Node): fails when a checked task covers an automated criterion with no referencing test, or when tests/tasks reference unknown criterion IDs. Tests for the script itself with fixture specs. *Done: removing an `AC-` reference from a test of a checked task makes it fail; `/open-pr` runs `pnpm verify:spec` and passes its result to `spec-reviewer`, which no longer performs the deterministic traceability check itself (verified on this task's PR).*
- [ ] **1.9** CI workflow `.github/workflows/ci.yml` on `pull_request` and push to `main`: `pnpm lint`, `pnpm typecheck`, `pnpm test:coverage`, `pnpm verify:spec`, `cargo fmt --check`, `cargo clippy -- -D warnings`, `cargo test` (Ubuntu runner with Tauri system deps); PR title validation (`<emoji> <type>(<scope>): <subject>`, allowed types from `docs/guides/contributing.md`).
- [ ] **1.10** Ruleset on `main`: require PR, require CI checks, linear history, block force push/deletion, no required approvals. *Done: a PR with a failing check cannot be merged.*
- [ ] **1.11** Checkpoint: tooling matches `docs/guides/testing.md` and `plan.md`; `docs/guides/development.md` lists all scripts.

### Phase 2 — Shared kernel (test-first)
- [ ] **2.1** `shared/errors`: `DomainError`, `ValidationError` (field + code), `NotFoundError`, `ConflictError` + tests.
- [ ] **2.2** `shared/utils/local-date.ts`: branded `LocalDate`, `parse`, `isValid`, `today(clock)`, `addDays`, `compare`, `diffInDays` + tests. _Covers: AC-001-22_
- [ ] **2.3** `shared/utils/period.ts`: `Period`, `periodRange(period, date)` (Monday weeks), `periodsBetween(period, from, to)` + tests (year/month edges, leap year). _Covers: AC-001-22_
- [ ] **2.4** `shared/ports`: `Clock`, `IdGenerator` (+ `SystemClock`, `CryptoIdGenerator`, `FixedClock`, `SequentialIdGenerator` fakes).
- [ ] **2.5** Checkpoint: Phase 2 criteria covered, coverage thresholds met, docs in sync.

### Phase 3 — Reading domain (test-first)
- [ ] **3.1** `Book`: factory + validation (title required/trimmed, `totalPages` positive int, default status) + tests. _Covers: AC-001-01, AC-001-02_
- [ ] **3.2** `Book` status transitions (start/finish/abandon/reopen, date rules) + tests. _Covers: AC-001-03, AC-001-04_
- [ ] **3.3** `ReadingSession`: factory + validation (one of pages/minutes, non-negative ints, `endPage` requires book, count mode) + tests. _Covers: AC-001-07, AC-001-10_
- [ ] **3.4** Page-mode derivation (`startPage` default, `pagesRead`, bounds vs `totalPages`, `reachedLastPage`) + tests. _Covers: AC-001-08, AC-001-09, AC-001-12_
- [ ] **3.5** `ReadingGoal`: metric/period combos, target, validity range, `isEffectiveOn(date)`, `close(date)` + tests. _Covers: AC-001-15_
- [ ] **3.6** `progress.ts`: book current page & percent from sessions + tests. _Covers: AC-001-20_
- [ ] **3.7** `streak.ts`: current & longest streak from reading dates + tests (gaps, today/yesterday, empty). _Covers: AC-001-21_
- [ ] **3.8** `goal-progress.ts`: progress for a period from aggregates; adherence history across periods with goal changes + tests. _Covers: AC-001-17, AC-001-18_
- [ ] **3.9** `heatmap.ts`: `buildHeatmap(dailyTotals, endDate)`, 53 weeks × 7 days (Monday-first), levels 0–4 + tests. _Covers: AC-001-23_
- [ ] **3.10** `ports.ts`: `BookRepository`, `ReadingSessionRepository`, `ReadingGoalRepository`, `ReadingStatsQuery` (daily totals in range, finished books in range, distinct reading days), shaped by use cases, not generic CRUD.
- [ ] **3.11** Checkpoint: every rule in `docs/domain/reading.md` maps to a criterion and a test; domain coverage ≥ 95/90.

### Phase 4 — Application use cases (test-first, in-memory fakes)
- [ ] **4.1** In-memory implementations of all ports in `tests/support/reading-fakes.ts`.
- [ ] **4.2** `AddBook`, `UpdateBook` + tests. _Covers: AC-001-01, AC-001-02_
- [ ] **4.3** `ChangeBookStatus` (start/finish/abandon/reopen) + tests. _Covers: AC-001-03, AC-001-04_
- [ ] **4.4** `ArchiveBook`, `DeleteBook` (only if no sessions, else `ConflictError`) + tests. _Covers: AC-001-05_
- [ ] **4.5** `ListBooks` (status filter, include archived flag) and `GetBookDetails` (book + progress + recent sessions) + tests. _Covers: AC-001-06, AC-001-20_
- [ ] **4.6** `LogReadingSession` (both modes, auto-start book, `reachedLastPage`) + tests. _Covers: AC-001-08, AC-001-10, AC-001-11, AC-001-12_
- [ ] **4.7** `EditReadingSession`, `DeleteReadingSession` + tests. _Covers: AC-001-13_
- [ ] **4.8** `ListReadingSessions` (date range, book filter, newest first, pagination) + tests. _Covers: AC-001-14_
- [ ] **4.9** `SetReadingGoal` (closes previous active same metric+period), `EndReadingGoal`, `ListReadingGoals` + tests. _Covers: AC-001-16, AC-001-19_
- [ ] **4.10** `GetGoalsProgress(date)`, `GetReadingStreak`, `GetReadingStats(range, granularity day/week/month)` + tests. _Covers: AC-001-17, AC-001-18, AC-001-21, AC-001-24_
- [ ] **4.11** Checkpoint: all domain/application criteria covered; application coverage ≥ 90/85.

### Phase 5 — Persistence (SQLite: migrations and ports → integration tests → implementations)
- [ ] **5.1** Add `tauri-plugin-sql` (sqlite) in Rust + JS; minimal capabilities (`sql:default`, `sql:allow-execute`). Verify the effective DB directory on Linux and document in `docs/architecture/database.md`.
- [ ] **5.2** `src-tauri/migrations/0001_create_reading_schema.sql` (books, reading_sessions, reading_goals; CHECK constraints, FK `ON DELETE RESTRICT`, indexes on `read_on`, `(book_id, read_on)`, `(metric, period, effective_from)`); register in `lib.rs`, preload, dev/prod DB names. Confirm `foreign_keys` is on.
- [ ] **5.3** `shared/database/SqlDatabase.ts` port + `TauriSqlDatabase` adapter.
- [ ] **5.4** `tests/support/BetterSqliteDatabase.ts` + `createTestDatabase()` applying all migration files in order; migration tests for constraints. _Covers: AC-001-25_
- [ ] **5.5** Integration test suites (failing) for `SqliteBookRepository`, `SqliteReadingSessionRepository`, `SqliteReadingGoalRepository` and `SqliteReadingStatsQuery`, written against the ports from 3.10 and the schema from 5.2. No implementation yet. *Done: suites compile and fail for missing implementations.*
- [ ] **5.6** `SqliteBookRepository` implementation; its suite passes. _Covers: AC-001-05, AC-001-06_
- [ ] **5.7** `SqliteReadingSessionRepository` implementation; its suite passes. _Covers: AC-001-13, AC-001-14_
- [ ] **5.8** `SqliteReadingGoalRepository` implementation; its suite passes. _Covers: AC-001-16, AC-001-19_
- [ ] **5.9** `SqliteReadingStatsQuery` implementation (aggregation SQL, no entity materialization); its suite passes. _Covers: AC-001-18, AC-001-24_
- [ ] **5.10** Complete `docs/architecture/database.md` (schema, migration rules: never edit applied migrations, naming).
- [ ] **5.11** Checkpoint: persistence criteria covered; schema matches `plan.md` and `docs/architecture/database.md`.

### Phase 6 — Wiring
- [ ] **6.1** `src/app/composition-root.ts`: build adapters, repositories, use cases (manual DI); expose via `ReadingModuleProvider` context.
- [ ] **6.2** `reading/presentation/hooks`: query keys factory + `useBooks`, `useBookDetails`, `useSessions`, `useGoalsProgress`, `useStreak`, `useReadingStats`, mutations with invalidation; tests (with fakes) written first. _Covers: AC-001-13_
- [ ] **6.3** End-to-end check: temporary dev page that adds a book and logs a session; verify rows with `sqlite3` on the dev DB; restart and confirm persistence; remove page afterwards. _Covers: AC-001-26 (manual)_
- [ ] **6.4** Checkpoint: data flows UI hook → use case → SQLite; docs in sync.

### Phase 7 — Presentation (behavior and tests before components)
- [ ] **7.1** ADR 0006 (design tokens & themes) + ADR 0007 (widget registry & layouts) + ADR 0008 (semantic icons & icon packs); `docs/architecture/ui/` (`theming.md`, `icons.md`, `widgets.md`; `component-reuse.md` already exists).
- [ ] **7.2** Add `react-router` + `lucide-react`; `src/app/router.tsx` with routes `/`, `/reading`, `/reading/books`, `/reading/books/:id`, `/reading/history`, `/reading/goals`, `/settings`.
- [ ] **7.3** `src/shared/ui/theme/`: `ThemeDefinition` type, built-in `light` and `dark` themes, `applyTheme()` (writes CSS variables) + tests.
- [ ] **7.4** Wire tokens into Tailwind v4 (`@theme inline`) and shadcn CSS variables; global base styles (body, focus ring, scrollbar) using tokens only. Lint rule or check that rejects raw hex colors in components.
- [ ] **7.5** `src/shared/ui/icons/`: `IconName` union of semantic names (`home`, `reading`, `settings`, `collapse-sidebar`, `add`...), `IconPack` type (`{ id, name, icons: Partial<Record<IconName, IconComponent>> }`), default Lucide pack, `IconProvider` (active pack, fallback to default) and `<AppIcon name size? />` using icon tokens. ESLint `no-restricted-imports` blocks `lucide-react` outside this folder + tests. _Covers: AC-001-34_
- [ ] **7.6** `settings` module, in persistence order: migration `0002_create_app_settings.sql` (`key TEXT PK`, `value TEXT JSON`, `updated_at`) and `SettingsRepository` port → integration tests → SQLite adapter; `GetPreference` / `SetPreference` use cases (test-first).
- [ ] **7.7** `ThemeProvider`: mode `system | light | dark`, listens to `prefers-color-scheme`, persists via settings, `localStorage` cache for first paint + tests. _Covers: AC-001-31_
- [ ] **7.8** `src/shared/ui/layout/sidebar/`: `NavItem` (icon, label, optional badge, active state, tooltip when collapsed), `NavGroup` + divider; `navigation.ts` declares module entries (id, label, icon, route, group) + tests. _Covers: AC-001-27_
- [ ] **7.9** `Sidebar`: floating panel, expanded/collapsed variants, header with "Meyz" + collapse toggle, Settings pinned at the bottom; accessible (`nav`, `aria-current`, `aria-expanded` on toggle, keyboard focus) + tests. _Covers: AC-001-27_
- [ ] **7.10** Collapse behavior: state persisted via settings, `Ctrl+B` shortcut, width transition respecting `prefers-reduced-motion`; `AppShell` = sidebar + content area that resizes with it + tests. _Covers: AC-001-28_
- [ ] **7.11** `home` module: empty monochrome `HomePage`.
- [ ] **7.12** Add base shadcn components needed (button, dialog, tabs, input, select, textarea, tooltip, switch, table), all styled through tokens.
- [ ] **7.13** `ReadingLayout`: module header with title, tabs (Overview / Books / History / Goals) and "+ Session" button + tests. _Covers: AC-001-29_
- [ ] **7.14** `LogSessionDialog`: optional book select, mode switch (end page / pages read), date (default today), minutes, notes; field-level validation errors; last-page prompt to finish the book + tests. _Covers: AC-001-29, AC-001-30_
- [ ] **7.15** Books tab: list with status filter, add/edit book dialog, status actions (start/finish/abandon/reopen/archive) + tests. _Covers: AC-001-06, AC-001-35_
- [ ] **7.16** Book detail page: progress (current page, %), sessions of the book + tests. _Covers: AC-001-20_
- [ ] **7.17** History tab: sessions table with date range/book filters, edit/delete session + tests. _Covers: AC-001-14, AC-001-35_
- [ ] **7.18** Goals tab: active goals with current progress, set/end goal dialog + tests. _Covers: AC-001-18, AC-001-35_
- [ ] **7.19** `src/shared/ui/widgets/`: `WidgetDefinition`, registry, `WidgetGrid`, `WidgetFrame` (title + container), layout merge logic + tests; layout persisted via settings. _Covers: AC-001-32_
- [ ] **7.20** `ReadingHeatmapWidget`: monochrome cells (`heatmap-0..4` tokens), month/weekday labels, tooltip (date, pages, minutes), legend; registered for the Reading overview + tests. _Covers: AC-001-23_
- [ ] **7.21** Reading Overview tab renders the widget grid from the saved layout + tests. _Covers: AC-001-32_
- [ ] **7.22** Settings page: theme mode selector; widget layout per module (toggle on/off, move up/down) + tests. _Covers: AC-001-31, AC-001-32_
- [ ] **7.23** Visual review in both themes and at the minimum window size; set `minWidth`/`minHeight` in `tauri.conf.json`. _Covers: AC-001-33 (manual)_
- [ ] **7.24** Checkpoint: all presentation criteria covered; walk through every screen in the running app.

### Phase 8 — Acceptance & release
- [ ] **8.1** App icons and metadata; `pnpm tauri build` for Linux (`.deb` / AppImage). Verify that the DB lands in the expected app data directory.
- [ ] **8.2** Complete `README.md` (overview, setup link, scripts), keeping the `> Become who you aspire to be.` quote right below the title, and `CHANGELOG.md` (Keep a Changelog format).
- [ ] **8.3** Acceptance review following [spec.md](spec.md#acceptance-review): every criterion verified (automated and manual) in the real app; deviations fixed or recorded in the backlog.
- [ ] **8.4** First release `v0.1.0` following the manual checklist in `docs/guides/contributing.md` (version bump PR, tag, GitHub Release with Linux bundles). *Done: bundles downloadable from the release page.*
