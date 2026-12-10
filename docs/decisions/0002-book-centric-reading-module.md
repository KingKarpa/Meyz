# 0002. Book-centric reading module

- **Status:** Accepted
- **Date:** 2026-12-09

## Context

_Decided during the initial planning (November 2026); recorded as an ADR on the date above._

Reading is the first habit area. Meyz will later track other habits (gym, study, …), which raises the question of modeling reading in its own terms or as one case of a generic "activity".

## Decision

Reading is its own feature module, `src/modules/reading`, modeled around **books**:

- `Book`, `ReadingSession` and `ReadingGoal` are reading-specific entities.
- A session records pages and/or minutes on a date. **A book is optional**, so reading that is not tied to a book can still be logged.
- Progress, streaks and goal progress are derived from sessions.

The rules are in [../domain/reading.md](../domain/reading.md) and the scope in [spec 001](../specs/001-reading-module/spec.md).

## Alternatives considered

- **A generic `activities` module** shared by every habit: rejected for now. Reading has concepts a generic model would blur, such as the book's current page, page mode versus count mode, and finishing a book.

## Consequences

- The reading domain stays expressive and simple to test.
- A future module (gym, study) does not get reading's model for free. Shared needs move to `src/shared/` when a second module actually needs them.
- The [roadmap](../architecture/overview.md#10-roadmap) explicitly revisits a shared "activities" core versus dedicated modules when more habit modules arrive. That outcome gets its own ADR.
