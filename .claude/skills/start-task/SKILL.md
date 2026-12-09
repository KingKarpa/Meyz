---
name: start-task
description: Start and carry out one task from the active spec's tasks.md following the Meyz workflow (branch naming, test-first, AC traceability, checks, docs, checkbox, emoji commit and PR). Use when the user types /start-task, optionally with a task ID like 3.1 or 001/3.1.
disable-model-invocation: true
argument-hint: "[task-id, e.g. 3.1 or 001/3.1]"
---

# Start task

Carry out **one task** of the active spec end to end, following `AGENTS.md`, `docs/guides/contributing.md` and `docs/guides/testing.md`. Those documents are the source of truth. If they disagree with this skill, follow them and point out the mismatch to the user.

Arguments: `$ARGUMENTS` (optional task ID: `3.1`, or `001/3.1` to name the spec).

## 1. Find the task

1. Find the active spec: the folder in `docs/specs/` named in `AGENTS.md` ("Current deliverable"). If `$ARGUMENTS` has the form `<spec>/<task>`, use that spec instead.
2. Read its `tasks.md`.
   - With a task ID: pick that task. Stop if it is already ticked (`- [x]`) or does not exist.
   - Without one: pick the **first unchecked** task in file order.
3. Collect:
   - the task ID, its text and its *Done:* condition, if any;
   - the `_Covers: AC-…_` criteria. Read each one in `spec.md` (section "Acceptance criteria").
   - the relevant parts of `plan.md`, `docs/domain/*.md` and `docs/architecture/` for this task.
4. Check that earlier tasks the work depends on are ticked. If any are not, tell the user which ones and ask whether to continue.

## 2. Prepare the branch

1. Choose the commit **type** from the table in `docs/guides/contributing.md` (e.g. `feat`, `chore`, `docs`, `db`, `test`, `ci`) and a **scope** (`reading`, `db`, `ui`, `adr`, `spec`, …).
2. Branch name: `<type>/<task>-<short-description>`, lowercase with hyphens (e.g. `feat/3.1-book-entity`).
3. Check `git status`. If the working tree has uncommitted changes that do not belong to this task, stop and ask.
4. If a remote exists: `git fetch origin` and create the branch from `origin/main`. Otherwise create it from the local `main`. If you are already on a branch for this task, reuse it.
5. Show the user a short summary before writing code: task, covered ACs, branch name, PR title (`<emoji> <type>(<scope>): <subject>`) and the planned steps. Then continue unless they object.

## 3. Behavior and tests first

Follow the "when tests are written" table in `docs/guides/testing.md`:

- **Domain, use cases, UI components:** write the tests first. Every covered automated criterion gets at least one test whose name starts with its ID: `it("AC-001-11: ...")`. Run them and confirm they fail **for the right reason** (missing behavior, not a typo). Commit the failing tests on their own:
  `✅ test(<scope>): add failing tests for <subject>` with the footer `Task: <spec>/<task>`.
- **Persistence:** migrations and ports first, then integration tests against real SQLite (`createTestDatabase()`), then the implementation.
- **Bug fix:** a regression test that fails without the fix comes first.
- **Tooling, docs, config tasks:** no test-first step. Use the task's *Done:* condition as the check.

Unit tests sit next to the code. Integration tests and helpers go in `tests/`.

## 4. Implement

- Respect the architecture rules in `AGENTS.md`:
  - The dependency rule: `domain` depends on nothing.
  - No business logic, SQL or `invoke()` in components.
  - Only semantic tokens and `<AppIcon />` in the UI.
  - Wire dependencies manually in `src/app/composition-root.ts`.
  - Derived values are computed, never stored.
  - Dates follow the `YYYY-MM-DD` convention.
- Respect the portability rules: Tauri path APIs, exact file-name casing, cross-platform `package.json` scripts, LF line endings.
- Schema changes go only in a **new** numbered migration. Never edit an applied one. Follow `.claude/skills/new-migration/SKILL.md` to create it.
- Do only what the task asks. Add anything out of scope to `docs/backlog.md`.

## 5. Verify

Run the checks that exist at this point in the project. Before Phase 1 is done, some scripts are missing; say which ones were skipped and why.

```bash
pnpm lint && pnpm typecheck && pnpm test
```

Once they exist, also run `pnpm test:coverage` and `pnpm verify:spec`. When Rust changed, also run `cargo fmt --check`, `cargo clippy -- -D warnings` and `cargo test` (in `src-tauri/`).

When the task touches code under `src/` or `src-tauri/`, run the `architecture-reviewer` subagent on the branch. Fix its "Must fix" items, and bring the "Should fix" items and questions to the user.

Never weaken, skip or delete a failing test to get green. Fix the cause, or explain to the user why the test is wrong.

## 6. Docs and checkbox

1. Update the living docs touched by the change (`docs/architecture/`, `docs/domain/`, `docs/guides/`, `docs/README.md` index). If a significant decision was made, add an ADR in `docs/decisions/`.
2. Tick the task in `tasks.md` (`- [ ]` → `- [x]`) in this same change.

## 7. Commit

Commit with the convention from `docs/guides/contributing.md`:

```text
<emoji> <type>(<scope>): <subject>

<why, when not obvious>

Task: <spec>/<task>
Co-Authored-By: <agent attribution line>
```

The subject is English, imperative, lowercase, has no trailing period, is about 72 characters at most, and uses the Unicode emoji character. Never commit secrets or `*.db` files.

## 8. Pull request (ask first)

Pushing and opening a PR are outward-facing. **Ask the user before pushing.** Once they confirm:

1. `git push -u origin <branch>`
2. `gh pr create --base main --title "<emoji> <type>(<scope>): <subject>"` with a body that follows `.github/pull_request_template.md` (or, if it does not exist yet, the "Pull requests" section of `contributing.md`): what, why, task, how it was tested, checklist with the covered `AC-…`.
3. Never merge the PR and never create tags or releases.

## 9. Report

Finish with:
- the task and branch;
- the covered ACs and the tests that reference them;
- the checks that ran and their results (and those skipped, with the reason);
- the docs updated;
- the next unchecked task in `tasks.md`.
