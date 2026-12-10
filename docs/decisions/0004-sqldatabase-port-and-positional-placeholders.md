# 0004. `SqlDatabase` port and `?` placeholders

- **Status:** Accepted
- **Date:** 2026-12-09

## Context

_Decided during the initial planning (November 2026); recorded as an ADR on the date above._

Repositories run SQL against SQLite. In the app this goes through the Tauri SQL plugin, which only works inside a running Tauri app. Repositories and migrations still need integration tests against real SQLite, in Node, using the same migration files as the app.

## Decision

- Repositories depend on a small **`SqlDatabase` port** in `src/shared/database/` that executes statements and selects rows. They never use the Tauri plugin directly.
- Two adapters implement it:
  - **`TauriSqlDatabase`** (Tauri SQL plugin) in the app;
  - **`BetterSqliteDatabase`** (better-sqlite3) in integration tests.

  Both adapters only execute SQL. Migrations are applied outside them: in the app, by the Tauri SQL plugin when the database is loaded; in tests, by a helper (`createTestDatabase()`) that creates an in-memory database, wraps it in a `BetterSqliteDatabase` and applies the app's migration files in order.
- SQL uses **`?` positional placeholders**, supported by both the plugin (sqlx) and better-sqlite3.

The port's exact shape is defined when it is implemented (spec 001, task 5.3) and described in `docs/architecture/database.md`.

## Alternatives considered

- **Calling the Tauri SQL plugin directly from repositories:** rejected. Repositories could then only be tested inside a running app.

## Consequences

- Repositories are tested in Node against real SQLite, so constraints and migrations are exercised for real.
- The two adapters must behave the same for the SQL the app uses. Placeholder style and types are kept to what both support.
- **Known limitation:** the Tauri SQL plugin uses a connection pool, so `BEGIN`/`COMMIT` issued from TypeScript may run on different connections. Atomic multi-statement writes are unreliable through this port. Spec 001 avoids them. A spike to solve it, a prerequisite for import and restore, is in [../backlog.md](../backlog.md) and will get its own ADR.
