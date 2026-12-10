# 0005. Goals with validity ranges

- **Status:** Accepted
- **Date:** 2026-12-09

## Context

_Decided during the initial planning (November 2026); recorded as an ADR on the date above._

Reading goals (pages, minutes, books or reading days per day, week, month or year) change over time. Past periods are shown as goal progress and adherence history. If a goal were edited in place, changing a target would rewrite whether past periods were met.

## Decision

- A goal has a **validity range**: `effectiveFrom` and an optional `effectiveUntil`. An empty `effectiveUntil` means active.
- **Changing a goal never edits it.** The current goal is closed (`effectiveUntil` = the day before the new goal's `effectiveFrom`) and a new goal is created.
- There is **at most one active goal per metric and period**.
- A goal applies to a period if it is effective on the **period's start date**.

Full rules: [../domain/reading.md](../domain/reading.md#reading-goal).

## Alternatives considered

- **Editing the goal in place:** rejected. A new target would be applied to past periods too, rewriting whether they were met.
- **Storing each period's result (met or not) when the period ends:** rejected. It stores derived values, which the architecture avoids, and the stored results would go stale when past sessions are edited or deleted.

## Consequences

- History keeps its original meaning: past periods are judged against the goal that applied to them.
- Goal queries must select the goal effective on a date, not just "the" goal for a metric.
- Goal rows accumulate over time. This is expected and cheap.
- "One active goal per metric and period" is enforced in the use case only. A database-level guarantee (a partial unique index) is a backlog idea in [../backlog.md](../backlog.md).
