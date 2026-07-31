# ADR-0001 — Game rules live only in `src/game/`, pure and tested

Date: 2026-08-01 · Status: accepted (established practice, now documented)

## Decision

All rule logic (dice, movement, stacking/carry, betting, traps, AI, final
scoring, persistence) lives in pure functions in `src/game/`, operating on the
state shape from `src/types/game.ts`. React components call those functions and
render the result; they never reimplement rules or hold derived rule state. Any
rule change ships with a unit test in `src/game/gameLogic.test.ts`.

## Consequences

- Rules are testable headlessly (34 tests, no DOM) and debuggable in isolation.
- UI bugs (layout, animation) stay cleanly separable from rule bugs.
- New UI features must not compute movement/betting/scoring inline — a review
  failure if they do.
- Mutating helpers must return a new `GameState`; components never mutate state
  in place (see ADR-0003).
