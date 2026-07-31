# AGENTS.md — src/game (rules engine)

- Pure logic only: no React, no Three.js, no DOM. `persistence.ts` is the sole
  file touching `localStorage`. Importing rendering libs here is a review failure.
- Mutating helpers return a NEW `GameState`; never mutate the argument. Every
  rule change ships a unit test in `gameLogic.test.ts` (34 tests).
- Don't add fields to `GameState` (`src/types/game.ts`) that can be derived from
  existing fields (ADR-0003). If a field must exist, also update
  `hydrateGameState` in `persistence.ts` or old saves break.
- `GOAL.md`'s "Core rules" section is authoritative: don't change game behavior
  to match a UI convenience (e.g. "tie" handling, donkey ranking).
- `ai.ts` is lightweight heuristics only — no deep simulation; AI actions must
  work as system actions under room identity gating (ADR-0002).
- `multiplayer.ts` client code must keep the polling/presence contract in
  `docs/agent/notices/2026-08-01-room-server-contract.md`.
