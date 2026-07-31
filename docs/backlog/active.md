# Active backlog

The only file that answers "what do I do next". Vague reminders live in the
parking lot, not here. Update this continuously as sub-tasks land.

## Current milestone — Game-feel polish + build hygiene (3D board)

`GOAL.md`'s "Tense and readable" and "Tactile and alive" bullets are the biggest
remaining gap: scoring has no transition feedback, and every production build
warns about a >500 kB main chunk (851 kB today — Three.js is in the main
bundle). The branch `full-3d` name and the map layouts are in place; the felt
experience is not.

## Next action — Code-split the Three.js board

- **What**: lazy-load `RaceBoard`/`mapLayouts` (the Three.js scene) into a
  separate chunk — `React.lazy` + `Suspense` around the board render in
  `GameScreen.tsx` (around line 323) — so the main chunk drops under 500 kB and
  `vite build` stops warning.
- **Why first**: removes warning noise from every verify run, cuts initial
  load on tunneled phones, and is a small self-contained change that does not
  touch rules or UI text.
- **Acceptance criteria**:
  - `./scripts/verify.sh` passes end to end.
  - `vite build` no longer prints the >500 kB chunk warning (or the board chunk
    is clearly split and the main chunk is < 500 kB).
  - Manual QA: `npm run dev`, start a 2-player hot-seat game, roll dice —
    3D board renders; `BoardFallback` still shows for WebGL-less browsers.
- **Blockers**: none known.
- **Last verification**: `./scripts/verify.sh` — GREEN (34 tests) on
  2026-08-01, before this milestone.

## In progress

_(nothing right now)_

## Queue after the next action

1. **Scoring transition feedback** — leg and final scoring summaries appear
   abruptly today (modal toggles at `GameScreen.tsx:539`); add motion/progress
   so scoring feels like part of the race, not a page swap.
2. **Turn clarity** — verify "whose turn / which camel leads / what bets are
   live" is readable at a glance in both 2D fallback and 3D; tighten hierarchy
   where it isn't.
3. **AI hand-off clarity** — AI turns advance as system actions (see
   `isAITurn` in `GameScreen.tsx:70`); make the hand-off visible and
   understandable mid-race (log entry + clear state).
4. **Trap legibility on the 3D board** — confirm trap placement, ownership, and
   effect are readable from all camera angles; improve visuals if not.

## Constraints to remember

- Hard constraints in `GOAL.md` (original work only, no hosted backend,
  self-hosted multiplayer only, Vietnamese-only UI) outrank everything else.
- Keep `src/game/` pure and tested; keep rendering in `src/components/`
  (ADR-0001).
