# Backlog

Items deliberately **left out of the current spec** ([specs/001-reading-module](specs/001-reading-module/spec.md)) so they are not forgotten. Each item notes where it came from and any decision already taken.

When an item is picked up, create a new spec folder (`specs/NNN-<name>/` with `spec.md`, `plan.md`, `tasks.md`) and remove it from here.

**Priority legend:** 🔴 required before relying on the app daily · 🟡 planned · ⚪ idea / nice to have

---

## Data reliability (backup, dumps, import)

> The architecture decisions require backup to be ready **before relying on the app daily for important data**.

- 🔴 **Atomic multi-statement writes (spike + ADR).** `tauri-plugin-sql` uses a connection pool, so `BEGIN`/`COMMIT` issued from TypeScript may run on different connections. Evaluate:
  1. a Rust command that opens its own connection and runs the whole transaction (preferred);
  2. a single SQL statement fed by JSON (`INSERT ... SELECT FROM json_each(?)`).
  Prerequisite for import and restore.
- 🔴 **Full database backup** (`.sqlite`) via `VACUUM INTO` (or the SQLite Online Backup API) to a user-chosen path. Needs `tauri-plugin-dialog` + `tauri-plugin-fs` with scoped capabilities. Never copy the live file (WAL).
- 🔴 **Full data dump (JSON)** of everything stored: books, sessions, goals, settings. Versioned format: `format`, `schemaVersion`, `exportedAt`, then one array per table. Document the format.
- 🔴 **Restore from backup**: `PRAGMA integrity_check`, migration-version check, automatic safety backup of the current DB, close connections, swap file, reload app.
- 🟡 **Import from JSON dump**: `zod` validation, transactional, merge by UUID (skip / overwrite policy) or replace.
- 🟡 **CSV export of reading sessions** (raw history).
- 🟡 **CSV export per chart/widget**: each widget can export the exact data it displays (e.g. heatmap → `date, pages, minutes`). Suggested design: an optional `exportData()` on `WidgetDefinition`, surfaced as an action in `WidgetFrame`.
- 🟡 **Backup guidance**: recommend storing backups on another disk/cloud folder; consider a reminder when the last backup is old.
- ⚪ Scheduled/automatic backups.
- ⚪ `docs/guides/backup.md` describing formats and procedures (write together with the items above).

## Reading module

- 🟡 Heatmap metric selector (pages ↔ minutes).
- 🟡 Charts with Recharts: pages/minutes per day/week/month, goal adherence over time.
- 🟡 Streak widget, goals-progress widget, current-book widget.
- ⚪ Database-level guarantee of "one active goal per metric+period" (partial unique index `WHERE effective_until IS NULL`); currently enforced in the use case only.
- ⚪ Book cover images, ISBN lookup.
- ⚪ Re-reading a book (multiple read-throughs of the same book).

## Presentation & customization

- 🟡 **Home page content** (currently an intentionally empty screen).
- 🟡 **Custom themes**: create/import themes as JSON (colors, fonts, radius, sizes), validated against the token model.
- 🟡 **Icon customization**: selectable icon packs and per-item icon overrides (other libraries or custom SVGs via `vite-plugin-svgr`). The semantic icon layer already supports this.
- ⚪ Free widget layout (drag & resize grid).
- ⚪ Sidebar side configurable (left/right).
- ⚪ Use sidebar badges (component supports them; no module uses them yet).
- ⚪ Configurable week start (currently Monday).
- 🟡 **UI language switch** in Settings (UI is English-only for now). Introduce an i18n library (e.g. `i18next` + `react-i18next`), extract UI strings into per-language resource files, store the chosen language in `app_settings`, default to the OS language when supported. Also localize date/number formatting (`Intl`). Portuguese (pt-BR) is the first additional language.

## Platform & tooling

- 🟡 **Windows executable**:
  - **Main path: GitHub Actions.** Workflow on `windows-latest` with `tauri-apps/tauri-action` (triggered by a `v*` tag or manually), attaching `.msi` and NSIS installers to the GitHub Release. The same workflow can build Linux and run tests. Requires the repository on GitHub.
  - **Local alternative for testing: cross-compile from WSL** with `cargo-xwin` (experimental, NSIS `-setup.exe` only): `rustup target add x86_64-pc-windows-msvc`, `cargo install --locked cargo-xwin`, `apt install nsis lld llvm clang`, then `pnpm tauri build --runner cargo-xwin --target x86_64-pc-windows-msvc`. The installer can be launched from WSL via `/mnt/c/...` for a quick check on the same machine.
  - Verify the DB location on Windows (`AppLocalData` vs plugin default path), app icon, and document both procedures in `docs/guides/development.md`.
  - Portability rules in `AGENTS.md` keep the code ready for this.
- 🟡 Desktop E2E tests once critical flows are stable.
- ⚪ Dependabot (or Renovate) for dependency and GitHub Actions updates.
- 🟡 **Standardized/automated release process** (to be designed by the owner). Options discussed: release-please (release PR with version bump + generated `CHANGELOG.md`, tag and GitHub Release on merge) and a build workflow attaching bundles to each release. Note: release-please expects the commit type at the very start, which conflicts with the current emoji-first format; decide the format together with the tool.
- ⚪ Auto-update / signed releases.

## Future modules

- 🟡 Other habit modules (gym, study, …). Revisit whether they share a generic "activities" core or stay dedicated modules like `reading`.
- ⚪ `calendar`: one-way import of events (OAuth 2.0 + PKCE, secure token storage).
- ⚪ `finances`: CSV/OFX statement import, categories, reports; encrypted storage for sensitive data.
