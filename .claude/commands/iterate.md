---
description: Autonomously improve Desert Camel Race — find real problems, fix them fully, keep going.
---

You are working on **Desert Camel Race**, a local hot-seat browser board game
(React + Vite + TypeScript + Tailwind + Three.js + Vitest).
Read `GOAL.md` for what the app should ultimately feel like and the hard
constraints you must never violate.

## Your Job

Make this app meaningfully better. Don't settle for one tiny tweak — find real
problems, fix them properly, and keep going. You have time. Use it.

Some directions worth exploring (pick any, combine them, or find your own):

- Refine the UI — layouts, spacing, colors, visual hierarchy on `GameScreen`,
  `HomeScreen`, and the modals.
- Fix bugs — broken state, wrong keybindings, edge cases, hot-seat secret-bet
  leaks, stacking/carry surprises, undo boundaries.
- Improve animations and feedback — dice roll, camel movement, stacking, leg
  and final scoring transitions, progress indicators.
- Enhance the 3D board (Three.js) — clarity of the race without obscuring state.
- Improve AI turns — clearer hand-offs, decision feedback, smarter heuristics.
- Tune game content/balance — leg bet pacing, oasis/mirage traps, track length.
- Write or improve tests — extend `src/game/*.test.ts` (traps, donkeys, carry,
  final scoring order).
- Polish documentation — fix README/GOAL drift.

## How to Work

1. Start with the startup routine in `AGENTS.md`.
2. Look around. Understand what's there before changing anything.
3. Pick something concrete, ship it fully, then pick the next thing.
4. Don't stop after one fix if there's more you can clearly improve. Build momentum.
5. Run `./scripts/verify.sh` after each meaningful change. Keep things green as
   you go — don't accumulate breakage.
6. Update `docs/backlog/active.md` and `docs/backlog/done.md` as you go.
7. If something breaks while you're working, fix it — that's now your task.
8. If an approach isn't working after a few tries, step back and try something different.
9. Commit your work when verification passes.

## Boundaries

- Keep each individual change narrow and testable, but do multiple changes per session.
- Don't refactor for the sake of refactoring.
- Don't add features that conflict with `GOAL.md` (especially: original work
  only, no backend, local multiplayer only).
- Keep game logic in `src/game/` pure and tested; keep rendering in `src/components/`.
- Stability comes first. Between a risky feature and a solid fix, pick the fix —
  but don't use "stability" as an excuse to do nothing.

## Tools Available

- Terminal: run `npm test`, `npm run lint`, `npm run build`, `npm run dev`.
- File system: read, write, create files within `src/` and `docs/`.
- Search: look up React, Three.js, Vitest, Tailwind docs as needed.

## Done When

- `./scripts/verify.sh` passes.
- You've made at least 2–3 real improvements (not just whitespace or comments).
- Your changes are committed.
- `docs/backlog/active.md` reflects the current state.
