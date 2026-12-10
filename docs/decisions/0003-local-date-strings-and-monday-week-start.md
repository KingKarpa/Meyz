# 0003. Local-date strings and Monday week start

- **Status:** Accepted
- **Date:** 2026-12-09

## Context

_Decided during the initial planning (November 2026); recorded as an ADR on the date above._

Habits are tracked per calendar day: a session belongs to "the day I read", whatever the time or time zone. Streaks, goal periods and the heatmap all group data by day, week, month and year, so the meaning of a date and of a week must be unambiguous.

## Decision

- **Calendar dates** (for example `readOn`, `startedOn`, `finishedOn`, `effectiveFrom`, `effectiveUntil`) are **local dates stored as `YYYY-MM-DD` strings**, without time or time zone.
- **Audit timestamps** (`createdAt`, `updatedAt`, `archivedAt`) are **ISO-8601 UTC**.
- **Weeks start on Monday** (ISO weeks) for goal periods, stats and the heatmap.
- "Today" comes from an injected clock, never read directly, so date logic is testable.

## Alternatives considered

- **Storing timestamps (with time zone or as UTC) and deriving the day when needed:** rejected. The derived day depends on the time zone in use, so a session could move to another day after travel or a daylight saving change, silently changing streaks and goal results.
- **JavaScript `Date` objects in the domain:** rejected. `Date` always carries a time and the local time zone, which is the ambiguity this decision avoids.
- **Weeks starting on Sunday:** rejected for now. Monday-first (ISO 8601) is a standard and keeps weeks consistent across goals, stats and the heatmap. A configurable start remains possible later.

## Consequences

- A day never shifts when the time zone or daylight saving time changes, and `YYYY-MM-DD` strings sort and compare correctly in SQL and in TypeScript.
- Date arithmetic (adding days, period ranges, differences) needs helpers in `shared/utils` instead of raw `Date` objects.
- Two kinds of time values coexist and must not be mixed: dates for the domain, UTC timestamps for auditing.
- A configurable week start is not supported. It is tracked in [../backlog.md](../backlog.md).
