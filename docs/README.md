# Meyz Documentation

Start with [`AGENTS.md`](../AGENTS.md) at the repository root for the project summary and rules.

## Structure

```text
docs/
├── README.md            # this index
├── backlog.md           # deferred work, so nothing is forgotten
├── architecture/        # how the system is built (living documents)
│   ├── overview.md
│   └── ui/              # theming, icons, widgets, component reuse
├── decisions/           # Architecture Decision Records (immutable once accepted)
├── domain/              # business rules per module (living documents)
├── guides/              # how to work on the project (setup, testing, contributing)
└── specs/               # one folder per deliverable: spec.md, plan.md, tasks.md
```

## Documents

| Document | Purpose |
|---|---|
| [architecture/overview.md](architecture/overview.md) | Goal, stack, layers, dependency rule, TS ↔ Rust boundary, persistence, conventions, roadmap. |
| [architecture/ui/component-reuse.md](architecture/ui/component-reuse.md) | How UI behavior is reused across modules (primitives, patterns, module content). |
| [domain/reading.md](domain/reading.md) | Reading module glossary, entities, rules and derived calculations. |
| [guides/contributing.md](guides/contributing.md) | Git workflow (trunk-based + PRs), commit convention with emojis, releases. |
| [guides/testing.md](guides/testing.md) | When tests are written (test-first), acceptance-criteria traceability, coverage thresholds, checkpoints. |
| [specs/001-reading-module/](specs/001-reading-module/) | Current deliverable: [spec](specs/001-reading-module/spec.md) (what/why), [plan](specs/001-reading-module/plan.md) (how), [tasks](specs/001-reading-module/tasks.md) (checklist). |
| [backlog.md](backlog.md) | Deferred items (backup, dumps, CSV exports, Windows build, customization, future modules). |

Planned documents (created by the tasks of spec 001):

- `architecture/database.md`: schema, migrations, database location.
- `architecture/ui/theming.md`, `icons.md`, `widgets.md`.
- `decisions/0000-template.md` and ADRs `0001`–`0008`.
- `guides/development.md`: environment setup (WSL2/Linux) and scripts.

## Conventions

- **Living vs. historical:** `architecture/`, `domain/` and `guides/` describe the current state and are updated with the code. `decisions/` and `specs/` record what was decided or requested at a point in time; don't rewrite accepted ADRs, supersede them with a new one.
- **Specs:** `specs/NNN-<name>/` with three-digit numbering (`001-reading-module`, `002-...`). `spec.md` = what and why, `plan.md` = how, `tasks.md` = atomic checklist.
- **ADRs:** `decisions/NNNN-short-title.md`, four-digit numbering, status `Proposed | Accepted | Superseded by NNNN`.
- All documentation is written in English.
