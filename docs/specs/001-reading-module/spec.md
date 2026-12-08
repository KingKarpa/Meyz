# Spec 001 — Reading Module

**What** we are building and **why**, as agreed with the owner. Technical approach: [plan.md](plan.md). Step-by-step checklist: [tasks.md](tasks.md).

## Summary

Meyz is a modular, local-first personal desktop app for tracking habits. This spec delivers the **project foundation** and its **first module, `reading`**: register books, log reading sessions, set reading goals, and see progress through history and widgets. It ends with the first release, `v0.1.0`.

## Goals

- Track reading habits with low friction: logging a session should take seconds.
- Keep goals honest over time: changing a goal never rewrites the meaning of past periods.
- Make progress visible: book progress, goal progress, streaks and a GitHub-style heatmap.
- Lay a foundation (architecture, tooling, workflow, theming) that future modules reuse.

## Scope

**In scope**

- Project foundation: repository, documentation, tooling, CI, Git workflow.
- Books: add, edit, change status (start, finish, abandon, reopen), archive, delete when unused.
- Reading sessions: log in page mode or count mode, with optional book, minutes and notes; edit and delete; history with filters.
- Goals: pages, minutes, books and reading days per period, with validity ranges; current progress.
- Derived stats: book progress, goal progress, current and longest streak, daily totals.
- Presentation: app shell, Home placeholder, Reading module screens, widgets (first: heatmap), Settings (theme, widget layout).
- Linux build and first manual release `v0.1.0`.

**Out of scope** (tracked in [../../backlog.md](../../backlog.md))

- Backup, restore, data dump (JSON), CSV exports, import. Required **before relying on the app daily**.
- Windows executable.
- UI language switch (UI is English only).
- Custom themes, icon packs, free widget layout, more widgets and charts.
- Other modules (gym, study, calendar, finances).

## Decisions taken with the owner

- **Book-centric** reading module (`src/modules/reading`), instead of a generic `activities` module.
- Sessions record pages read, duration in minutes, notes and current page (start/end page). **A book is optional** on a session.
- Goals: pages / minutes / books / reading days, per period.
- Package manager **pnpm**. Development and first target: **WSL2 / Linux**.
- UI text in **English**.
- Code, identifiers and documentation in **English**.

## Domain

Entities, rules and derived calculations are defined in [../../domain/reading.md](../../domain/reading.md).

## Presentation requirements

### App shell

- **Collapsible floating sidebar on the left** to switch modules (Home, Reading; Settings pinned at the bottom); main content on the right.
  - Floating panel: rounded card with a border, inset from the window edges.
  - **Expanded:** header with "Meyz" and a collapse toggle in the top-right corner; items with icon, label (truncated with ellipsis) and an optional count badge; dividers between groups.
  - **Collapsed:** icon-only rail; the toggle moves to the top; badges overlap the icon corner; labels shown as tooltips.
  - Active item: tinted background and accent text/icon.
  - Collapsed state is remembered; `Ctrl+B` toggles it; no width animation under `prefers-reduced-motion`.
  - Badges are supported by the component but not used by any module yet.
- **Home:** intentionally empty monochrome screen for now.

### Reading module

- Header with **tabs**: Overview / Books / History / Goals, and an always-visible **"+ Session"** button opening a modal.
- **Overview:** widget grid. First widget: **GitHub-style reading heatmap** (pages per day, last 53 weeks, monochrome levels, tooltip with date, pages and minutes).
- **Books:** list with status filter, add/edit dialog, status actions; book detail with progress and its sessions.
- **History:** sessions table with date range and book filters; edit and delete.
- **Goals:** active goals with current progress; set and end goals.

### Widgets

- Module overviews render widgets that the user can **toggle on/off and reorder** in Settings (fixed responsive grid; free drag/resize later).

### Themes and customization

- Monochrome **Light** (white background, black text and icons) and **Dark** (black background, white text and icons). Default follows the OS, with manual override (System / Light / Dark).
- Built for future customization: every visual value is a **semantic design token**; themes are data, so custom themes (colors, fonts, radius, sizes) can be added later without touching components.
- Icons from **Lucide** behind a semantic icon layer, so icon packs or per-item icons can be added later.
- Preferences (theme, collapsed sidebar, widget layouts) are persisted.

## Acceptance criteria

Numbered, verifiable criteria. Automated criteria must be referenced by at least one test (`it("AC-001-07: ...")`); `_(manual)_` criteria are verified at checkpoints and in the acceptance review. IDs are never reused or renumbered. See [../../guides/testing.md](../../guides/testing.md).

### Books

- **AC-001-01** Adding a book requires a non-empty title (trimmed); `totalPages`, when given, must be a positive integer.
- **AC-001-02** A new book starts with status `want_to_read`.
- **AC-001-03** Only these status transitions are allowed: start (`want_to_read → reading`), finish (`reading → finished`), abandon (`reading → abandoned`), reopen (`finished | abandoned → reading`). Any other transition is rejected.
- **AC-001-04** Starting sets `startedOn`; finishing sets `finishedOn`; `finishedOn` is never before `startedOn`.
- **AC-001-05** A book with sessions cannot be deleted (conflict error) but can be archived; a book without sessions can be deleted.
- **AC-001-06** The books list can be filtered by status and hides archived books unless requested.

### Reading sessions

- **AC-001-07** A session must have `pagesRead > 0` or `durationMinutes > 0`; all numeric values are non-negative integers.
- **AC-001-08** Page mode requires a book; `startPage` defaults to the book's current page (0 if none) and `pagesRead = endPage − startPage` is stored.
- **AC-001-09** In page mode, `endPage < startPage` is rejected, and `endPage > totalPages` is rejected when `totalPages` is known.
- **AC-001-10** Count mode accepts `pagesRead` with or without a book.
- **AC-001-11** Logging the first session of a `want_to_read` book starts it, with `startedOn` = the session date.
- **AC-001-12** Reaching the book's last page returns `reachedLastPage`; the book is not finished automatically.
- **AC-001-13** Editing or deleting a session updates every derived value that depends on it (current page, progress, goals, streaks, stats).
- **AC-001-14** History lists sessions newest first, filterable by date range and book, with pagination.

### Goals

- **AC-001-15** Only valid metric/period combinations are accepted (`books` → month/year; `reading_days` → week/month/year; `pages`/`minutes` → any); `targetValue` is a positive integer.
- **AC-001-16** Setting a goal for a metric+period that already has an active goal closes the previous one (`effectiveUntil` = the day before the new `effectiveFrom`) and creates the new one; at most one goal is active per metric+period.
- **AC-001-17** A goal applies to a period if it is effective on the period's start date; changing a goal does not change the result of past periods.
- **AC-001-18** Goal progress for the period containing a date is: sum of pages, sum of minutes, count of books finished in the period, or count of distinct reading days, according to the metric.
- **AC-001-19** Ending a goal sets `effectiveUntil`; afterwards there is no active goal for that metric+period.

### Derived values and dates

- **AC-001-20** A book's current page is its latest `endPage`; progress is `currentPage / totalPages` when `totalPages` is known.
- **AC-001-21** The current streak counts consecutive reading days ending today, or yesterday when there is no session today yet; the longest streak is the longest run ever.
- **AC-001-22** Weeks run Monday–Sunday; period ranges are correct across month and year boundaries and leap years.
- **AC-001-23** The heatmap covers the last 53 weeks (Monday-first); level 0 means no reading, levels 1–4 are relative to the maximum daily value in the range.
- **AC-001-24** Reading stats return pages and minutes totals per day, week or month for a date range.

### Persistence

- **AC-001-25** The database rejects invalid data through constraints (enums, positive values, page/book rules, foreign keys), independently of the domain validation.
- **AC-001-26** _(manual)_ Data persists after closing and reopening the app; development and production use separate database files.

### Presentation

- **AC-001-27** The sidebar navigates between Home, Reading and Settings; the current item is marked active (`aria-current`).
- **AC-001-28** The sidebar collapses and expands with its toggle and with `Ctrl+B`; the state is remembered; in collapsed mode labels are available as tooltips/accessible names.
- **AC-001-29** The "+ Session" button is available on every Reading tab and opens the session dialog; a valid submit saves, closes the dialog and refreshes the displayed data; validation errors are shown on the corresponding fields.
- **AC-001-30** When a session reaches the book's last page, the user is asked whether to finish the book; confirming finishes it, declining keeps it as `reading`.
- **AC-001-31** Theme mode can be System, Light or Dark; System follows OS changes live; the choice is remembered.
- **AC-001-32** Widgets can be turned on/off and reordered in Settings; the overview renders the enabled widgets in the saved order; widgets added in new versions appear appended.
- **AC-001-33** _(manual)_ Both themes are legible and consistent at the minimum window size; no component uses colors outside the theme tokens.
- **AC-001-34** Icons are resolved by semantic name through the active icon pack, falling back to the default pack.
- **AC-001-35** Books, History and Goals tabs show their data with the available actions (book status actions, session edit/delete, set/end goal), each wired to its use case.

## Acceptance review

Performed at the end of the spec (task in [tasks.md](tasks.md)), before the release:

- `pnpm verify:spec`, `pnpm test:coverage` and CI green on `main`; all tasks checked.
- `pnpm tauri dev` on WSL2, walking through every acceptance criterion: add a book, log sessions in page mode and count mode, finish a book via the last-page prompt, set and change a goal, check progress, streak and heatmap, toggle widgets and theme, collapse the sidebar; restart the app and confirm everything persisted.
- `v0.1.0` GitHub Release with Linux bundles downloadable.
