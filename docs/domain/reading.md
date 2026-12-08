# Reading Domain

Business rules of the `reading` module (`src/modules/reading/domain/`). This is a **living document**: it describes the rules as currently intended/implemented. Keep it in sync with the code and its tests.

## Glossary

| Term | Meaning |
|---|---|
| **Book** | Something the user reads. Articles or other texts can also be registered as books. |
| **Reading session** | One record of reading on a given day: pages and/or minutes, optionally tied to a book. |
| **Page mode** | Logging a session by the page reached (`endPage`); pages read are derived. Requires a book. |
| **Count mode** | Logging a session by the number of pages read (`pagesRead`) directly. Works with or without a book. |
| **Current page** | The latest `endPage` recorded for a book. Derived, never stored. |
| **Reading goal** | A target for a metric over a period (e.g. 20 pages/day, 24 books/year), valid during a date range. |
| **Metric** | What a goal measures: `pages`, `minutes`, `books` (finished), `reading_days` (days with at least one session). |
| **Period** | The window a goal is measured over: `day`, `week` (Monday–Sunday), `month`, `year`. |
| **Streak** | Consecutive days with at least one reading session. |
| **Adherence** | Whether the goal was met in each past period. |

## Book

Fields: `id (UUID)`, `title`, `author?`, `totalPages?`, `status`, `startedOn?`, `finishedOn?`, `createdAt`, `updatedAt`, `archivedAt?`.

Rules:

- `title` is required (trimmed, non-empty). `totalPages`, when present, is a positive integer.
- `status`: `want_to_read | reading | finished | abandoned`.
- Transitions:
  - `want_to_read → reading` (start; sets `startedOn`)
  - `reading → finished` (finish; sets `finishedOn`)
  - `reading → abandoned`
  - `finished | abandoned → reading` (reopen)
- `finishedOn ≥ startedOn`.
- A book with sessions cannot be deleted; it can be **archived** instead.

## Reading session

Fields: `id`, `bookId?`, `readOn (LocalDate)`, `startPage?`, `endPage?`, `pagesRead?`, `durationMinutes?`, `notes?`, `createdAt`, `updatedAt`.

Rules:

- At least one of `pagesRead > 0` or `durationMinutes > 0`.
- All numbers are non-negative integers.
- **Page mode** (book required): the user gives `endPage`; `startPage` defaults to the book's current page (0 if none); `pagesRead = endPage − startPage`. `endPage ≥ startPage` and, when known, `endPage ≤ totalPages`. `pagesRead` is **stored** so history stays stable if the book changes later.
- **Count mode:** the user gives `pagesRead` directly; `startPage`/`endPage` stay empty.
- `endPage` without a book is invalid.
- Logging the first session of a `want_to_read` book **starts** it automatically, with `startedOn` = the session's `readOn`.
- Reaching `totalPages` returns a `reachedLastPage` flag; the UI asks whether to finish the book. The book is never finished silently.

## Reading goal

Fields: `id`, `metric`, `period`, `targetValue`, `effectiveFrom`, `effectiveUntil?`, `createdAt`.

Rules:

- `targetValue` is a positive integer.
- Valid metric/period combinations: `books` → `month | year`; `reading_days` → `week | month | year`; `pages` and `minutes` → any period.
- At most **one active goal** per (metric, period). Changing a goal closes the current one (`effectiveUntil` = the day before the new goal's `effectiveFrom`) and creates a new one, so history keeps its original interpretation.
- `effectiveUntil ≥ effectiveFrom` when set; `effectiveUntil` empty means active.
- A goal applies to a period if it is effective on the **period's start date**.

## Derived values (never stored)

- **Book current page:** latest `endPage` among the book's sessions.
- **Book progress:** `currentPage / totalPages` when `totalPages` is known.
- **Goal progress:** sum of the metric within the period containing a given date, compared to the target. `books` counts books with `finishedOn` in the period; `reading_days` counts distinct `readOn` dates.
- **Adherence history:** goal progress for each past period, using the goal effective at each period's start.
- **Current streak:** consecutive days with a session ending today, or yesterday if there is no session today yet (today is not counted as broken until it ends).
- **Longest streak:** the longest run of consecutive reading days ever.
- **Heatmap:** daily totals over the last 53 weeks (Monday-first), with intensity levels 0–4: level 0 when there is no reading, otherwise `ceil(4 × value / max)` where `max` is the highest daily value in the displayed range.

## Dates and time

- Calendar dates (`readOn`, `startedOn`, `finishedOn`, `effectiveFrom`, `effectiveUntil`) are local dates stored as `YYYY-MM-DD` strings, without time zone.
- Audit timestamps (`createdAt`, `updatedAt`, `archivedAt`) are ISO-8601 UTC.
- Weeks start on Monday (ISO). Configurable week start is in the backlog.
