# Testing

How and **when** tests are written in Meyz, how they are tied to the specs, and how we verify that what was built matches what was planned.

## Principle: behavior first, then code

Expected behavior is defined, and its tests written, **before** the implementation. A test is first seen **failing** (red), then the minimum code makes it pass (green), then the code is improved with the tests still green (refactor).

| Layer | Order | Notes |
|---|---|---|
| Shared kernel, domain, use cases | **Test first (TDD)** | Rules come from `docs/domain/<module>.md` and the spec's acceptance criteria. Use in-memory fakes and a fixed clock. |
| Persistence | Migrations and ports (interfaces) first → **integration tests** against real SQLite → **then** repository implementations | No repository is implemented before its integration tests exist and fail. |
| UI components | Behavior defined and **tests written before** the component | Tests cover behavior (rendering of states, interactions, validation, accessibility roles), not visual details. Styling is refined freely afterwards. |
| Bug fixes | **Regression test first**, reproducing the bug and failing | Then the fix. The test stays forever. |
| Rust | Test first when the behavior is testable in isolation | `cargo test`. |

**Making the order visible:** in test-first tasks, the first commit of the branch contains only the (failing) tests, e.g. `✅ test(reading): add Book validation tests`, and the next commits the implementation. Squash merge keeps one commit per task on `main`; the PR history shows the order. `/open-pr` checks this order from the branch history (test commits before implementation commits) and reports it; it is not a semantic review concern.

## Test types and locations

| Type | Tool | Location |
|---|---|---|
| Unit (domain, use cases, utils) | Vitest | Next to the code: `Book.test.ts` beside `Book.ts` |
| Component | Vitest + React Testing Library (jsdom) | Next to the component: `LogSessionDialog.test.tsx` |
| Integration (repositories, migrations, queries) | Vitest + `better-sqlite3`, `:memory:` DB with the real migration files | `tests/integration/` |
| Test helpers (fakes, builders, test DB) | — | `tests/support/` |
| Rust | `cargo test` | `src-tauri/` (inline `#[cfg(test)]` modules) |
| Desktop E2E | To be chosen (backlog) | — |

## Acceptance criteria and traceability

Each spec lists **numbered acceptance criteria** in its `spec.md`:

```markdown
- **AC-001-11** Logging the first session of a `want_to_read` book starts it, with `startedOn` = the session date.
- **AC-001-33** _(manual)_ Both themes are legible at the minimum window size.
```

- **ID format:** `AC-<spec>-<nn>`. IDs are never reused or renumbered; new criteria are appended.
- Criteria marked `_(manual)_` are verified in checkpoints (below), not by automated tests.
- Each task in `tasks.md` lists the criteria it delivers: `_Covers: AC-001-08, AC-001-09_`.
- **Every automated criterion is referenced by at least one test**, by putting the ID at the start of the test name:

```ts
it("AC-001-11: starts a want_to_read book on its first session", () => { ... });
```

A test may reference several IDs; a criterion may be covered by several tests (unit + integration + component).

### `pnpm verify:spec`

A Node script (`scripts/verify-spec.mjs`, cross-platform) that runs in CI and fails when:

1. a **checked** task in any `tasks.md` covers an automated criterion that **no test** references;
2. a test references a criterion ID that **does not exist** in any `spec.md` (typo or removed criterion);
3. a task references an unknown criterion ID.

Criteria of unchecked tasks are not required yet, so the check grows with the work. When a task is ticked, its criteria must be covered.

### Deterministic vs. semantic checks

Traceability is verified at two levels, both run by `/open-pr` before a pull request is opened (skill and subagent created in task 0.14 of spec 001):

| Check | Answers | Tool |
|---|---|---|
| **Deterministic** | Does every automated criterion of a checked task have a test that references its ID? Are all referenced IDs valid? | `pnpm verify:spec` |
| **Semantic** | Does the referenced test actually prove the criterion? Does the implemented behavior match the spec and `docs/domain/`? Are required scenarios (including error cases) missing? | `spec-reviewer` subagent |

- **Until `verify:spec` exists** (task 1.8 of spec 001), `spec-reviewer` performs both checks.
- **Once it exists**, `/open-pr` runs it and passes the result to `spec-reviewer`, which only performs the semantic check.
- `spec-reviewer` does not review architecture or code style; that is `architecture-reviewer`'s job.

## Coverage

Collected with `@vitest/coverage-v8`; thresholds enforced in CI (`pnpm test:coverage`).

| Area | Lines / statements / functions | Branches |
|---|---|---|
| **Global** | 80% | 80% |
| `src/modules/*/domain/**` | 95% | 90% |
| `src/modules/*/application/**` | 90% | 85% |
| `src/shared/utils/**` | 90% | 85% |

Coverage is an **alert**, not the goal: the acceptance-criteria check proves the planned behavior is tested; coverage reveals code that no test exercises. Excluded from coverage: generated files, `src/app/main.tsx`, type-only files, shadcn primitives in `src/shared/ui/components/`. Thresholds may only be lowered with a documented reason in the PR.

## Checkpoints: validating against the plan

- **End of each phase** (a checkpoint task in `tasks.md`):
  1. `pnpm verify:spec` and `pnpm test:coverage` green; no open **Must fix** or **Question** from `spec-reviewer` on the phase's pull requests.
  2. Every criterion delivered in the phase reviewed against `spec.md` and `docs/domain/`; manual criteria checked in the running app when applicable.
  3. Living docs updated; deviations from the spec/plan recorded (spec/plan updated or item added to `docs/backlog.md`).
- **End of the spec** (acceptance review, before the release): all acceptance criteria verified, automated and manual, following the spec's "Acceptance review" section in the real app.

## Commands

| Command | Purpose |
|---|---|
| `pnpm test` | Unit, component and integration tests |
| `pnpm test:watch` | Watch mode during TDD |
| `pnpm test:coverage` | Tests with coverage thresholds |
| `pnpm verify:spec` | Acceptance-criteria traceability check |
| `cargo test` (in `src-tauri/`) | Rust tests |

These scripts are created in tasks 1.5 and 1.10 of spec 001.
