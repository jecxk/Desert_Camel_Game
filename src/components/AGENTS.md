# AGENTS.md — src/components (React UI)

- Rendering only: call pure functions from `src/game/`; never reimplement rules
  inline (ADR-0001). Read state from the `GameState` passed in props.
- `GameScreen.tsx` (~2.2k lines) contains `RaceBoard` — a Three.js scene with
  lerp-animated camels, dice drop, and particles. Keep board animation in the
  rAF loop, not in React state. Dispose WebGL resources on unmount and map
  change (pattern at `GameScreen.tsx:1226`).
- `BoardFallback` is the 2D no-WebGL path: every board feature added to 3D must
  have a 2D equivalent or a graceful absence.
- All visible strings are Vietnamese (ADR-0004); game-log lines come from
  `src/game/` and are Vietnamese too.
- Map-dependent board geometry lives in `mapLayouts.ts` (not in `RaceBoard`);
  keep per-map transforms and decoration there.
