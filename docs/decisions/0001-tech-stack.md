# 0001. Tech stack

- **Status:** Accepted
- **Date:** 2026-12-09

## Context

_Decided during the initial planning (November 2026); recorded as an ADR on the date above._

Meyz is a personal desktop app for tracking habits. It must work offline, keep its data in a local file, run on Linux / WSL2 first and build for Windows later. It is maintained by one person, so the stack should be small, well documented and testable without a running app.

## Decision

- **Desktop shell:** Tauri 2.
- **Interface:** React + TypeScript, built with Vite.
- **Styling and components:** Tailwind CSS + shadcn/ui, styled only through design tokens (token model and themes: ADR 0006, planned in task 7.1).
- **Icons:** Lucide, behind a semantic icon layer (icon packs: ADR 0008, planned in task 7.1). **Charts:** Recharts.
- **Data:** SQLite as the single source of truth, accessed from TypeScript through the Tauri SQL plugin.
- **UI data fetching and caching:** TanStack Query.
- **Tests:** Vitest + React Testing Library for TypeScript; `cargo test` for Rust.
- **Package manager:** pnpm.
- **Rust** only when a plugin or web API is not enough. Domain logic, use cases and validation stay in TypeScript.
- **Architecture style:** a local-first modular monolith with one feature module per habit area, applying Clean Architecture and Ports & Adapters pragmatically.

The current stack, code structure and boundaries are kept up to date in [../architecture/overview.md](../architecture/overview.md).

## Alternatives considered

- **An HTTP backend, a Node server or Docker for the database:** rejected. A personal local app does not need a server, and SQLite is a file opened by the app itself.
- **A DI container:** rejected. Dependencies are wired manually in a single composition root.
- **Full DDD, microservices, event sourcing or distributed queues:** rejected as premature complexity.

## Consequences

- Everything works offline, with no infrastructure to run.
- Data safety depends on the app: backup, restore and export are required before relying on Meyz daily (see [../backlog.md](../backlog.md)).
- Domain and use cases are plain TypeScript, testable with Vitest without Tauri.
- Native work needs Rust knowledge and Tauri capabilities, so it is kept to thin, justified adapters.
- Charting and other library choices may be revisited when needs grow. Each replacement gets its own ADR.
