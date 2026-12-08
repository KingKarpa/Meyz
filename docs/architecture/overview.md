# Architecture Overview

How Meyz is built: goals, stack, layers, boundaries and conventions. This is a **living document**: keep it in sync with the code. Individual decisions and their rationale are recorded as ADRs in [../decisions/](../decisions/).

> Origin: this document evolved from the initial architecture specification (written in Portuguese under the working title "Personal Dashboard").

## 1. Goal

Meyz is a personal desktop application to record and track recurring habits, such as reading, gym and studying. It supports goals, history, charts and widgets, stores data locally, and will support backup, export, import and restore.

In the future it may integrate with calendars (e.g. Google Calendar) and add a finance module, initially through statement imports and, if feasible, through authorized integration with financial providers.

**Current scope:** the `reading` module. See [../specs/001-reading-module/](../specs/001-reading-module/).

## 2. Stack

| Responsibility | Technology | Notes |
|---|---|---|
| Desktop application | **Tauri 2** | Desktop packaging and access to native APIs |
| Interface | **React + TypeScript** | Screens, components and interaction |
| Frontend build | **Vite** | Development environment and build |
| Styles and components | **Tailwind CSS + shadcn/ui** | Styled exclusively through design tokens (see [ui/](ui/)) |
| Icons | **Lucide** | Behind a semantic icon layer (`<AppIcon />`) |
| Charts | **Recharts** | Visualizations and reports; re-evaluate if needed |
| Local data | **SQLite** | Embedded persistence, no server |
| Database access | **Tauri SQL plugin** | SQLite operations called from TypeScript through a `SqlDatabase` port |
| Async data/caching | **TanStack Query** | Queries and cache invalidation in the UI |
| Native code | **Rust** | Only when plugins or web APIs are not enough, or there is a technical justification |
| TS tests | **Vitest + React Testing Library** | Domain, use cases, UI; integration tests on real SQLite |
| Rust tests | **cargo test** | Native operations |
| Package manager | **pnpm** | |

### Operational decisions

- **No HTTP backend:** no server, Node backend or remote services just for local persistence.
- **No Docker for SQLite:** the database is a file opened by the application itself.
- **Database location:** the application data directory resolved by Tauri path APIs (verify the effective location used by the SQL plugin on each platform).
- **Separate databases:** `meyz.dev.db` (development), `meyz.db` (production), `:memory:` (tests).
- **Offline-first:** external connections are optional integrations.
- **Platforms:** Linux / WSL2 first; Windows executable planned (see [../backlog.md](../backlog.md)). Code stays portable (see `AGENTS.md`).

## 3. Layers

A **local-first modular monolith** organized by feature modules, applying **Clean Architecture** and **Ports & Adapters** pragmatically.

1. **Presentation:** pages, components, forms, charts, widgets and React hooks.
2. **Application:** use cases (e.g. log reading session, set goal, get goal progress).
3. **Domain:** entities, value objects, validations, calculations and the ports (contracts) use cases need.
4. **Infrastructure:** SQLite repositories and queries, Tauri adapters, external API clients.
5. **Native (Tauri/Rust):** commands, plugins and OS-specific operations.

**Dependency rule:** the domain is independent of React, SQLite and Tauri; use cases consume ports; infrastructure implements ports; React calls use cases through hooks. Rust code must not become a second, duplicated domain.

Do not force every layer onto every module: create only files and abstractions that serve a real purpose.

## 4. Code structure

```text
meyz/
├── src/
│   ├── app/                    # main.tsx, App.tsx, router.tsx, composition-root.ts, providers/, layouts/
│   ├── modules/
│   │   ├── reading/
│   │   │   ├── domain/         # Book, ReadingSession, ReadingGoal, calculations, ports
│   │   │   ├── application/    # use cases
│   │   │   ├── infrastructure/ # SQLite repositories and stats queries
│   │   │   └── presentation/   # hooks, pages, components, widgets
│   │   ├── home/
│   │   └── settings/           # app preferences (theme, widget layouts)
│   ├── shared/
│   │   ├── errors/
│   │   ├── database/           # SqlDatabase port + Tauri adapter
│   │   ├── ports/              # Clock, IdGenerator
│   │   ├── utils/              # local dates, periods
│   │   └── ui/                 # theme/, icons/, widgets/, layout/, patterns/, hooks/, components/
│   └── styles/
├── src-tauri/
│   ├── src/                    # main.rs, lib.rs (+ native features when needed)
│   ├── migrations/             # numbered .sql migrations
│   ├── capabilities/
│   ├── icons/
│   ├── Cargo.toml
│   └── tauri.conf.json
├── tests/
│   ├── integration/            # repositories against real SQLite
│   └── support/                # fakes, test database helpers
├── docs/
├── AGENTS.md
└── README.md
```

Folders are created when they have content, not in advance. Future modules (e.g. `calendar`, `finances`) get their own folder under `src/modules/` only when implemented. If the Rust code grows, organize it by native feature (`backup/`, …) instead of generic services.

## 5. TypeScript ↔ Rust boundary

Prefer **TypeScript** for domain, use cases, validation, reports, React and SQLite access via the plugin.

Use **Tauri plugins** before writing Rust by hand for files, dialogs, SQL, notifications and other supported operations.

Create **Rust commands (`#[tauri::command]`)** only when there is a need for:

- a native API not covered by a suitable plugin;
- OS- or hardware-specific integration;
- controlled execution of privileged operations;
- intensive processing with a measured advantage;
- advanced SQLite operations (e.g. atomic import/restore, backup) that justify a custom implementation.

Commands are **thin adapters**: they receive parameters, validate the boundary, delegate to native modules and return results. No business rules in IPC handlers.

In TypeScript, wrap `invoke()` in adapters (e.g. `TauriBackupService`); React components never call native APIs directly.

## 6. Persistence

- SQLite is the **source of truth**; React state and caches do not replace persistence.
- **Versioned migrations** from the start; never edit an applied migration. Details in `database.md` (created with the persistence tasks).
- Derived values (progress, streaks, goal progress) are computed, never stored.
- Backups must be consistent with the database open: use `VACUUM INTO` or the SQLite Online Backup API, never a naive file copy (WAL).
- Planned (see backlog): full backup (`.sqlite`), JSON dump, CSV exports, import and restore with validation, transactions and protection of existing data. Avoid keeping backups only on the same disk as the database.
- Sensitive data (future finances, external tokens) needs specific protection; **SQLite has no automatic encryption**. Never export secrets in plain text.

## 7. Implementation conventions

- Business rules never live in React components.
- Components never run SQL or invoke native commands directly; they go through use cases and adapters.
- Repositories reflect use-case needs, not a mandatory generic CRUD layer.
- Reports and charts may use dedicated SQL projections without materializing full entities (pragmatic read/write separation).
- Dependencies are assembled manually in a central **composition root**; no DI container.
- Tauri capabilities follow least privilege.
- No logic duplicated between TypeScript and Rust.
- No full DDD, microservices, event sourcing or distributed queues.
- UI conventions: [ui/](ui/) (design tokens, icons, widgets, component reuse).

## 8. Testing strategy

- **Vitest:** entities, validations, calculations and use cases, with in-memory fakes and a fixed clock.
- **React Testing Library:** components and forms with logic.
- **Integration with real SQLite:** migrations, constraints and repositories, using the same migration files as the app.
- **cargo test:** Rust functions and services.
- **Desktop E2E:** added once critical flows are stable (backlog).

Details in `../guides/testing.md` (created with the tooling tasks).

## 9. Future integrations

- **Calendars:** independent `calendar` module; start with one-way read/import of events; evaluate two-way sync later with an explicit conflict strategy. OAuth 2.0 with PKCE for desktop apps and secure token storage.
- **Finances:** `finances` module when there is a concrete need. Prioritize CSV/OFX import, categorization and reports. Bank integration requires evaluating providers and Open Finance authorizations; never assume unrestricted access to bank APIs.

## 10. Roadmap

1. **Reading module:** books, sessions, goals, history, widgets, offline operation ([spec 001](../specs/001-reading-module/)).
2. **Data reliability:** backup, restore, export and import (required before daily use; see backlog).
3. **More habit modules:** gym, study, … (revisit a shared "activities" core vs. dedicated modules).
4. **Calendar:** authentication and reading of external events.
5. **Finances:** statements, transactions, categories and, if feasible, authorized providers.

---

**General criterion:** start small, preserve separation of concerns and grow the architecture as needs are proven, avoiding premature complexity.
