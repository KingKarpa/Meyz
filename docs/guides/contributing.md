# Contributing

Git workflow, commit convention and release process for Meyz.

## Workflow: trunk-based with short-lived branches and pull requests

- **`main` is the only long-lived branch** and must always build, pass CI and run. There is no `stage`/`develop` branch; CI on each pull request plays the validation role.
- **Every change goes through a pull request** from a short-lived branch created from the latest `main`. A branch lives hours to a few days, never weeks.
- **One task = one branch = one pull request.** Tasks are the numbered checkboxes in `docs/specs/<NNN>-<name>/tasks.md` of the active spec. Keep pull requests small and focused.
- Exception: work completed before the repository existed (Phase 0 planning and project tooling) was delivered together in the bootstrap pull request. Every task after it follows one task = one PR.
- **Squash merge only.** The pull request becomes a single commit on `main`, and the **PR title becomes the commit message**. History on `main` stays linear: one commit per step.
- Delete the branch after merging (automatic in the repository settings).
- The only direct commit to `main` is the initial commit that creates the repository.

### Branch names

```text
<type>/<task>-<short-description>     # change tied to a task of the active spec
<type>/<short-description>            # change outside any spec
```

Examples: `feat/3.1-book-entity`, `docs/0.4-initial-adrs`, `chore/1.4-eslint-prettier`, `fix/streak-month-boundary`.

Use lowercase and hyphens. `<type>` is one of the commit types below.

### Incomplete features

Because small pull requests reach `main` continuously, a feature may land in parts. Every pull request must leave the app working. Unfinished screens stay unreachable (no navigation entry) until complete.

## Commit convention: Conventional Commits + emoji

```text
<emoji> <type>(<scope>): <subject>

<body: what and why, optional>

<footer: optional>
```

Examples:

```text
✨ feat(reading): add LogReadingSession use case
🐛 fix(reading): prevent negative pages when end page is before start page
✅ test(reading): add regression test for streak across month boundary
📝 docs(adr): add ADR 0004 for SqlDatabase port
🗃️ db(reading): add migration 0002_create_app_settings
```

The emoji comes **first**, followed by a space and the Conventional Commit header.

> If release automation is adopted later (e.g. release-please, which expects the type at the very start), this order may need to change. See `docs/backlog.md`.

### Types

| Type | Emoji | Use | Version bump |
|---|---|---|---|
| `feat` | ✨ | New feature | minor |
| `fix` | 🐛 | Bug fix (always with a regression test) | patch |
| `perf` | ⚡ | Performance improvement | patch |
| `security` | 🔒 | Security fix or hardening | patch |
| `revert` | ⏪ | Revert a previous commit | patch |
| `refactor` | ♻️ | Code change without behavior change | none |
| `test` | ✅ | Add or update tests | none |
| `docs` | 📝 | Documentation, ADRs, specs | none |
| `style` | 🎨 | Formatting only, no logic change | none |
| `ui` | 💄 | Visual changes: styles, themes, layout | none |
| `db` | 🗃️ | Migrations and schema | none |
| `chore` | 🔧 | Configuration and tooling (ESLint, Vite, tsconfig, Tauri) | none |
| `build` | ⬆️ | Add or update dependencies (`build(deps): ⬆️ ...`) | none |
| `ci` | 👷 | GitHub Actions workflows | none |
| `remove` | 🔥 | Remove code or files | none |

Special commits:

- Initial commit: `🎉 chore: initial commit`.
- Release commits: `🔖 release: v0.1.0` (see Releases).
- A breaking change adds `!` after the type/scope (e.g. `✨ feat(db)!: ...`) and a `BREAKING CHANGE:` footer.

### Rules

- **Scope:** the affected area: `reading`, `settings`, `home`, `ui`, `theme`, `icons`, `db`, `tauri`, `adr`, `spec`, `deps`. Optional for project-wide changes.
- **Subject:** English, imperative ("add", not "added"), lowercase, no trailing period, about 72 characters max.
- **Body:** explain *why* when it is not obvious.
- **Footer:** `Task: <spec>/<task>` to link the commit to its task (e.g. `Task: 001/3.2`); `BREAKING CHANGE: ...` when applicable.
- Use the Unicode emoji character (✨), not the shortcode (`:sparkles:`).
- Commits authored with an AI agent end with a `Co-Authored-By:` line.
- Commits inside a branch may be less polished; the **PR title** is what lands on `main` and must follow this convention. CI validates the PR title.

## Pull requests

Every pull request follows `.github/pull_request_template.md`:

- **What** changed and **why**.
- **Task** (e.g. `001/3.2`) or "outside any spec".
- **How it was tested** (commands, manual checks).
- **Checklist:**
  - [ ] Tests written **before** the implementation (failing tests committed first in test-first tasks)
  - [ ] Acceptance criteria covered: `AC-…` (each referenced by a test name)
  - [ ] Bug fix includes a regression test that fails without the fix
  - [ ] `pnpm lint && pnpm typecheck && pnpm test:coverage && pnpm verify:spec` pass (plus `cargo clippy` / `cargo test` if Rust changed)
  - [ ] Documentation updated (`docs/`, ADR if a decision was made)
  - [ ] Task checkbox ticked in `tasks.md`
  - [ ] Out-of-scope findings added to `docs/backlog.md`

Before merging: CI is green and the diff was reviewed. There is no required approval (single maintainer); review is reading the diff, optionally with an AI review.

## Releases

- **Versioning:** [Semantic Versioning](https://semver.org). Tags are `vX.Y.Z`.
- **Before 1.0:** `feat` bumps the **minor** (`0.1.0` → `0.2.0`), fixes bump the **patch**. Breaking changes also bump the minor while in `0.x`.
- **Milestones:**
  - `v0.1.0`: first release, when the reading module works end to end (end of spec `001-reading-module`).
  - `v1.0.0`: when the app is reliable for daily use, meaning all 🔴 items in `docs/backlog.md` (backup, restore, data dump) are done.
- **Manual process for now** (a standardized/automated process is planned, see `docs/backlog.md`):
  1. Branch `release/vX.Y.Z` from `main`.
  2. Bump the version in **all three** files: `package.json`, `src-tauri/Cargo.toml`, `src-tauri/tauri.conf.json`.
  3. Update `CHANGELOG.md`: new `## [X.Y.Z] - YYYY-MM-DD` section summarizing the commits since the last tag (`git log vPREV..main --oneline`), grouped by type.
  4. Open the PR `🔖 release: vX.Y.Z`, wait for CI, squash-merge.
  5. Tag the merge commit on `main` and push the tag: `git tag -a vX.Y.Z -m "vX.Y.Z"` then `git push origin vX.Y.Z`.
  6. Build locally (`pnpm tauri build`) and create the GitHub Release with the bundles and the changelog section: `gh release create vX.Y.Z <bundles> --title vX.Y.Z --notes-file <notes>`.

## Repository settings (GitHub)

- Merge button: **squash only**, default commit message = **pull request title**.
- **Automatically delete head branches** after merge.
- Ruleset / branch protection on `main` (once CI exists): require a pull request, require CI status checks to pass, require linear history, block force pushes and deletion. No required approvals.
