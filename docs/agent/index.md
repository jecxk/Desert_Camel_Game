# Agent docs index

Everything an agent needs, in one table of contents. Read this after the root
`AGENTS.md`, before touching code.

## Core

- [GOAL.md](../../GOAL.md) — vision: how the finished game should feel + hard
  constraints. Every task is checkable against it.
- [docs/agent/continuity.md](continuity.md) — the cross-session workflow:
  pickup order, notices, backlog rules, handoff checklist.
- [docs/backlog/active.md](../backlog/active.md) — what to do next, right now.
- [docs/backlog/roadmap.md](../backlog/roadmap.md) — committed future work.
- [docs/backlog/parking-lot.md](../backlog/parking-lot.md) — uncommitted ideas.
- [docs/backlog/done.md](../backlog/done.md) — completed work, newest first.
- Verification: `./scripts/verify.sh` — the one canonical command
  (typecheck → lint → test → build). Never invent ad hoc verification.

## Notices

- [2026-08-01-room-server-contract.md](notices/2026-08-01-room-server-contract.md) —
  `server.js` room API contract (polling interval, TTLs, payload cap) that
  client code must not break silently.
- [2026-08-01-node-not-on-path.md](notices/2026-08-01-node-not-on-path.md) —
  this machine's non-interactive shells lack `node`/`npm` on PATH; export it
  first.

## Decisions (ADRs)

- [ADR-0001](../decisions/ADR-0001-pure-game-logic.md) — game rules live only
  in `src/game/`, pure and unit-tested; components never reimplement rules.
- [ADR-0002](../decisions/ADR-0002-self-hosted-multiplayer-only.md) — no hosted
  backend; rooms are in-memory in `server.js` and die with the host process.
- [ADR-0003](../decisions/ADR-0003-gamestate-single-source-of-truth.md) —
  `src/types/game.ts` is the single game state shape; derived data is computed,
  never stored.
- [ADR-0004](../decisions/ADR-0004-vietnamese-ui-only.md) — all user-facing
  text is Vietnamese.

## Package map

- `src/game/` — pure rules engine: dice, movement, betting, traps, ai,
  finalBetting, persistence, maps, multiplayer client. Contract: `src/game/AGENTS.md`.
- `src/components/` — React UI: `GameScreen` (~2.2k lines, contains the
  Three.js `RaceBoard` and the 2D `BoardFallback`), `HomeScreen`, `Modal`,
  `HowToPlayGuide`, `mapLayouts` (3D track geometry). Contract: `src/components/AGENTS.md`.
- `src/types/` — shared types only, no logic. `game.ts` is the state schema
  (see ADR-0003).
- `server.js` — self-hosted room server: serves `dist/` and in-memory rooms.
  Contract: room-server notice above; usage in README "Host A Room For Friends".
- `scripts/verify.sh` — the one canonical verification command.
- `prompt/improve.md` — the autonomous-session prompt for unattended sessions.
