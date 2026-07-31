# Continuity — how work flows across sessions

Desert Camel Race is developed by agents that never remember each other. This
file is the handoff protocol. Root `AGENTS.md` is the entry point; this file is
the how.

## New session pickup (exact order, before touching code)

1. Read root `AGENTS.md`.
2. Read `GOAL.md` — the bar and the hard constraints.
3. Read `docs/backlog/active.md` — the only "what do I do next" source.
4. Read `docs/agent/index.md`; read every notice whose "Revisit When" is still
   open and that touches your area.
5. Skim `docs/backlog/done.md` (newest entries suffice) so you don't redo work.
6. Scope with search: `rg` the symbols/files you'll touch; read only those plus
   the nearest subtree `AGENTS.md`/README.
7. Run `./scripts/verify.sh`. A red baseline is now your first task, before
   anything else.
8. Update `active.md` to mark what you picked up — then start changing code.

## Continuous documentation

- Update `docs/backlog/active.md` the moment a sub-task lands or a plan
  changes — never only at session end.
- When a change removes a limitation, delete or adjust the notice/gotcha that
  mentions it, in the same commit.

## Notices

Write a dated notice when something is too important to lose but too small for
an ADR: a trap, a subtle invariant, a temporary compat rule, a cross-package
contract.

- Filename convention: `docs/agent/notices/YYYY-MM-DD-short-topic.md`.
- Fixed template:
  - **Status** — active / resolved
  - **Scope** — what it applies to
  - **Related** — files/symbols
  - **Why it matters**
  - **Required behavior**
  - **Revisit when** — the expiry condition
- Index the notice in `docs/agent/index.md` the same day it is added, resolved,
  or deleted.

## Backlog

- `active.md` must always answer: current milestone, exact next action,
  acceptance criteria, blockers, and the last verification command + result.
  Convert anything vague into a concrete next action, or demote it to the
  parking lot.
- `roadmap.md` = committed future work. `parking-lot.md` = uncommitted ideas.
  `done.md` = completed-milestone log, newest first, one line per shipped change.

## Subtree AGENTS.md

- Write one per major package only when it carries hard boundaries or
  invariants that cost real time to rediscover (`src/game/AGENTS.md`,
  `src/components/AGENTS.md`). 3–6 bullets, no workflow repetition.
- Don't write one where root rules already suffice — that is noise.

## Handoff checklist (run every time work pauses, even mid-session)

1. `active.md` updated: exact next action + acceptance criteria; finished items
   moved to `done.md`; last verification command + result recorded.
2. Notices: add/index any trap discovered; delete or mark resolved any stale
   one, same commit.
3. ADR written if a decision now shapes how agents should think about the
   codebase long-term.
4. Run `./scripts/verify.sh`; record the result in `active.md`.
5. Commit when green (inspect `git status`, `git diff`, match the style of
   `git log --oneline`). Don't push unless asked.
