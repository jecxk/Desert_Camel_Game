# ADR-0003 — `src/types/game.ts` is the single source of truth for game state

Date: 2026-08-01 · Status: accepted

## Decision

`GameState` and every type it references are defined once in
`src/types/game.ts`. All game modules, the room payloads, the localStorage
schema, and the UI share that one shape. Derived data (rankings, scoring
summaries, valid moves, camel lookup maps) is computed from `GameState` on
demand — never stored in it.

## Consequences

- `persistence.ts` can trust one schema; `hydrateGameState` backfills new
  fields with defaults so old saves keep loading.
- Adding a field touches exactly one type + one hydrate path; the existing
  tests keep the contract honest.
- Room state in `server.js` is just `GameState | null` plus a small envelope —
  no parallel schema to drift.
- Storing derivable data in state (e.g. a "leader" field) is a review failure.
