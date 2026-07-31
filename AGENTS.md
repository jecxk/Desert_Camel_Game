# AGENTS.md — Desert Camel Race

Read this first, every session, before changing anything. Full index of durable
knowledge: `docs/agent/index.md`.

## Current state

Desert Camel Race is a playable, original browser board game (Vietnamese UI)
about a chaotic camel race: 5 racing camels + 2 reverse-moving donkeys,
stacking/carry movement, leg and final betting, and traps. It is a static Vite
app with `localStorage` persistence for hot-seat play, plus an optional
self-hosted room server (`server.js`, in-memory, no accounts) for friends via a
local tunnel. The board is a Three.js 3D scene (`RaceBoard` in `GameScreen.tsx`)
with three maps and a 2D fallback for browsers without WebGL. The last shipped
change automated leg scoring; the current milestone is game-feel polish +
build hygiene — see `docs/backlog/active.md`.

## Startup routine

1. Read `GOAL.md` — the bar for how the app should feel and the hard
   constraints (original work only, no hosted backend, self-hosted multiplayer
   only, Vietnamese-only UI).
2. Read `docs/backlog/active.md` — the only place that answers "what do I do
   next". Skim `docs/backlog/done.md` so you don't redo finished work.
3. Read `docs/agent/index.md` then `docs/agent/continuity.md`; read any notice
   that touches your area before starting.
4. Scope with search before reading files: `rg` the symbols/area you'll touch,
   then read only the relevant module plus the nearest subtree
   `AGENTS.md`/README.
5. Get oriented in the code (don't change yet):
   - `src/types/game.ts` — the single source of truth for game state shape.
   - `src/game/` — pure game logic; read `src/game/AGENTS.md` first.
   - `src/components/` — React UI; read `src/components/AGENTS.md` first.
   - `src/game/gameLogic.test.ts` — the existing test suite (34 tests). Extend it.
6. Establish a green baseline: run `./scripts/verify.sh`. If it's red before
   you touch anything, fixing it is now your first task.
7. Update `docs/backlog/active.md` as soon as you pick something up — not at
   the end of the session. Update it continuously as sub-tasks land.

## Instruction maintenance

- You may edit `AGENTS.md`, subtree `AGENTS.md`s, and `docs/` when it improves
  future safety or speed. Keep the root concise; push detail into
  `docs/agent/notices/` or `docs/decisions/`.
- Delete stale instructions in the same change that obsoletes them (example:
  the old "no backend" line was removed when `server.js` shipped).

## Common tasks

- Game rules (dice, movement, stacking, betting, traps, AI, scoring) →
  `src/game/` — pure functions, unit-tested, no React/Three imports.
- React UI, 3D board, modals → `src/components/`.
- Room lobby / multiplayer sync → contract notice in `docs/agent/index.md` +
  `server.js` + `src/game/multiplayer.ts`.
- Autonomous sessions (no user input) → `prompt/improve.md`, the canonical
  unattended-work prompt.
- Verifying anything → `./scripts/verify.sh` (typecheck → lint → test → build).

## Current gotchas

- `npm run build` warns the main chunk is >500 kB (851 kB, Three.js in the
  main bundle). Harmless today; code-splitting the board is the next action.
- Non-interactive shells on this machine may lack `node`/`npm` on PATH →
  run `export PATH="/opt/homebrew/bin:$PATH"` first (see the notice).
- The working branch is `full-3d` (not `main`) and is often ahead of
  `origin/full-3d`. Don't push unless asked.
- `src/game/` must stay pure — importing React/Three/DOM into it is a review
  failure. `persistence.ts` is the only file that touches `localStorage`.
- All user-facing text is Vietnamese (ADR-0004). Untranslated English strings
  are a violation unless explicitly requested.
- `dist/` is committed; `verify.sh` rebuilds it.
- "t3 checkpoint" commits in history are automation artifacts — ignore them.

## Handoff rules

- Unfinished work → `docs/backlog/active.md` (exact next action + acceptance
  criteria + last verification result).
- Durable small traps/invariants/contracts → dated notice in
  `docs/agent/notices/`, indexed in `docs/agent/index.md` the same day.
- Architecture decisions → `docs/decisions/ADR-*`.
- One canonical verification command: `./scripts/verify.sh`. Run it and record
  the result in `active.md` every time work pauses.

<!-- TEMPORARY PRIORITY — delete when done: current focus is game-feel polish
plus build hygiene for the 3D board (see active.md milestone). Other roadmap
items are on hold until this milestone lands. -->
