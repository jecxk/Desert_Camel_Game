# AGENTS.md — startup routine

Read this first, every session, before changing anything.

## Startup routine

1. Read `GOAL.md` — the bar for how the app should feel and the hard constraints.
2. Read `docs/backlog/active.md` — what's in flight and what's queued next.
   Skim `docs/backlog/done.md` so you don't redo finished work.
3. Get oriented in the code (don't change yet):
   - `src/types/game.ts` — the single source of truth for game state shape.
   - `src/game/` — pure game logic (dice, movement, betting, traps, ai,
     persistence, scoring). This is where rules live; keep it pure and tested.
   - `src/components/` — React UI (`GameScreen`, `HomeScreen`, modals, board).
   - `src/game/gameLogic.test.ts` — the existing test suite. Extend it.
4. Establish a green baseline: run `./scripts/verify.sh`. If it's red before you
   touch anything, fixing it is now your first task.

## Project facts

- Stack: React 19 + Vite + TypeScript + Tailwind v4 + Three.js (3D board) + Vitest.
- Commands: `npm run dev`, `npm test`, `npm run test:watch`, `npm run lint`, `npm run build`.
- `npm run build` runs `tsc -b` first (typecheck), then `vite build`.
- No backend. Static site. Persistence via `localStorage`.
- The board is rendered with Three.js/WebGL inside `GameScreen`.
- All UI text is in Vietnamese. Do not change the language or add untranslated
  English strings without an explicit request.

## Working rules

- Keep game logic in `src/game/` pure and unit-tested; keep rendering in
  `src/components/`. Don't blur the two.
- Each change narrow and testable. Multiple changes per session is good;
  one giant tangled change is not.
- Run `./scripts/verify.sh` after each meaningful change. Keep it green.
  This runs: typecheck → lint → test → production build.
- Update `docs/backlog/active.md` and `docs/backlog/done.md` as you go.
- Commit when verification passes.

## Autonomous iteration

For sessions running without direct user input, reference the `iterate` command
(`prompt/iterate.md` or `.claude/commands/iterate.md`). It provides the same
routine plus the expectation of shipping 2–3 real improvements, not just fixes.

## Manual QA reference

The "Manual QA Checklist" and "Known Limitations" in `README.md` describe the
flows that must keep working: start 2 and 8 players, human-only and mixed AI,
rolling, stacking/carry, leg bets, leg scoring, final bets, finishing, reset,
refresh-and-continue, and single-action undo.
