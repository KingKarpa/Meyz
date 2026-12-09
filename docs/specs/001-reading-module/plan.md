# Plan 001 — Reading Module

**How** [spec 001](spec.md) is implemented. Architecture-wide rules: [../../architecture/overview.md](../../architecture/overview.md). Checklist: [tasks.md](tasks.md).

## Target code structure

```text
src/
  app/              main.tsx, App.tsx, router.tsx, composition-root.ts, providers/, layouts/
  modules/reading/
    domain/         Book.ts, ReadingSession.ts, ReadingGoal.ts, progress.ts, streak.ts, goal-progress.ts, heatmap.ts, ports.ts
    application/    AddBook.ts, UpdateBook.ts, ChangeBookStatus.ts, ArchiveBook.ts, DeleteBook.ts, ListBooks.ts, GetBookDetails.ts,
                    LogReadingSession.ts, EditReadingSession.ts, DeleteReadingSession.ts, ListReadingSessions.ts,
                    SetReadingGoal.ts, EndReadingGoal.ts, ListReadingGoals.ts,
                    GetGoalsProgress.ts, GetReadingStreak.ts, GetReadingStats.ts
    infrastructure/ SqliteBookRepository.ts, SqliteReadingSessionRepository.ts, SqliteReadingGoalRepository.ts, SqliteReadingStatsQuery.ts
    presentation/   hooks/ (TanStack Query), pages/, components/, widgets/
  modules/home/     presentation/pages/HomePage.tsx
  modules/settings/ domain/, application/, infrastructure/ (theme, sidebar state, widget layouts)
  shared/           errors/, database/ (SqlDatabase port + Tauri adapter), utils/ (local-date, period), ports/ (Clock, IdGenerator)
                    ui/ (theme/, icons/, widgets/, layout/sidebar/, patterns/, hooks/, components/ from shadcn)
src-tauri/          src/lib.rs, migrations/0001_create_reading_schema.sql, migrations/0002_create_app_settings.sql, capabilities/default.json
tests/              integration/ (real SQLite via better-sqlite3), support/ (fakes, test DB helpers)
```

Unit tests sit next to the code (`Book.test.ts` beside `Book.ts`).

## Key technical choices

- **`SqlDatabase` port** (`execute(sql, params)`, `select<T>(sql, params)`) in `shared/database`: `TauriSqlDatabase` (plugin-sql) in the app, `BetterSqliteDatabase` in integration tests. Repositories are tested against real SQLite in Node, running the same migration files.
- SQL uses **`?` positional placeholders** (supported by both sqlx and better-sqlite3).
- **Migrations:** `.sql` files in `src-tauri/migrations/`, registered in `lib.rs` via `include_str!` + `preload` in `tauri.conf.json`.
- **Databases:** `meyz.dev.db` (debug / `import.meta.env.DEV`) vs `meyz.db` (release); tests use `:memory:`.
- **Validation:** hand-written in the domain (no library); `zod` only at the future import boundary. **Dates:** `date-fns`.
- **Routing:** `react-router`. **Icons:** `lucide-react` behind `<AppIcon />`.
- **Known risk:** plugin-sql uses a connection pool, so multi-statement `BEGIN/COMMIT` from TypeScript is unreliable. This spec avoids writes that need atomic multi-statement transactions (the only two-write case, auto-starting a book on first session, is harmless if partially applied). Import/restore resolves it later (backlog spike + ADR).

## Database schema (summary)

Becomes `docs/architecture/database.md` in task 5.10.

- `books`: `id` PK, `title` (non-empty), `author`, `total_pages` (> 0), `status` (CHECK enum), `started_on`, `finished_on` (≥ `started_on`), `created_at`, `updated_at`, `archived_at`.
- `reading_sessions`: `id` PK, `book_id` FK → `books` `ON DELETE RESTRICT` (nullable), `read_on`, `start_page`, `end_page`, `pages_read`, `duration_minutes`, `notes`, timestamps. CHECKs: progress > 0 (pages or minutes), `end_page` requires `book_id`, `end_page ≥ start_page`. Indexes: `read_on`, `(book_id, read_on)`.
- `reading_goals`: `id` PK, `metric` and `period` (CHECK enums + valid combinations), `target_value` (> 0), `effective_from`, `effective_until` (≥ from), `created_at`. Index: `(metric, period, effective_from)`.
- `app_settings`: `key` PK, `value` (JSON text), `updated_at`.

## Presentation design

### Theme token model

Becomes `docs/architecture/ui/theming.md` (task 7.1).

- Colors: `background`, `surface`, `surface-hover`, `foreground`, `foreground-muted`, `border`, `accent` (= foreground in monochrome themes), `danger`, `heatmap-0..4`.
- Typography: `font-sans`, `font-mono`, `font-size-base`, `font-weight-strong`.
- Navigation: `nav-item-hover`, `nav-item-active-background`, `nav-item-active-foreground`, `badge-background`, `badge-foreground`.
- Shape: `radius`, `radius-panel`, `border-width`, `shadow-panel`.
- Icons: `icon-size`, `icon-size-sm`, `icon-stroke-width`.
- Layout: `sidebar-width`, `sidebar-collapsed-width`, `sidebar-inset`.
- `ThemeDefinition { id, name, mode: 'light' | 'dark', tokens }`. `ThemeProvider` writes tokens to `:root`; Tailwind v4 `@theme inline` and shadcn variables map onto them.
- Preferences persist in SQLite (`app_settings`); the theme is also cached in `localStorage` only to avoid a flash on startup.

### Icon layer

Becomes `docs/architecture/ui/icons.md` (task 7.1).

- Components use `<AppIcon name="reading" />` with semantic names (`IconName` union); `lucide-react` is imported only in `src/shared/ui/icons/`.
- `IconPack { id, name, icons: Partial<Record<IconName, IconComponent>> }`; names resolve through the active pack with fallback to the default Lucide pack. Only the default pack ships now.

### Widget model

Becomes `docs/architecture/ui/widgets.md` (task 7.1).

- `WidgetDefinition { id, moduleId, title, component, defaultEnabled }` registered per module.
- Layout preference per module: `[{ widgetId, enabled }]` (order = display order), merged with the registry (new widgets appended, unknown ids dropped).

### Component reuse

Follows [../../architecture/ui/component-reuse.md](../../architecture/ui/component-reuse.md).

## Verification

Strategy and rules: [../../guides/testing.md](../../guides/testing.md).

- **Order:** domain, use cases and UI are test-first; persistence goes migrations + ports → integration tests → implementations (Phase 5); bug fixes start with a regression test.
- **Traceability:** every task lists the acceptance criteria it covers; every automated criterion is referenced by a test; `pnpm verify:spec` runs in CI.
- **Coverage:** global 80%; domain 95/90; application 90/85; shared utils 90/85 (lines/branches).
- **Checkpoints:** a validation task at the end of each phase; acceptance review before the release (task 8.3).
- Per task: `pnpm lint && pnpm typecheck && pnpm test` (plus `pnpm test:coverage`, `pnpm verify:spec`, `cargo test` / `cargo clippy` once available).
- Domain/application: Vitest with in-memory fakes and a fixed clock.
- Persistence: integration tests on real SQLite (`:memory:`) running the actual migration files.
- App: `pnpm tauri dev` → add book, log session (page mode and count mode), set goal; inspect the dev DB with `sqlite3`; restart and confirm data persists.
