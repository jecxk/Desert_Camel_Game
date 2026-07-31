# Roadmap — committed future work

In priority order. An item becomes the exact next action in `active.md` when
its turn comes. Not committed to: `parking-lot.md`.

- **Game-feel polish** (current milestone):
  - Scoring transition feedback (leg + final) — see queue in `active.md`.
  - Turn / lead / live-bet clarity at a glance (2D and 3D).
  - AI turn hand-off clarity.
  - Dice / camel / stacking motion refinements on the 3D board.
- **Build hygiene**:
  - Code-split the Three.js board so the main chunk drops under 500 kB
    (currently 851 kB; this is the exact next action in `active.md`).
  - Reassess bundle size after the split.
- **Game content/balance**:
  - Leg bet pacing (ticket values +5/+3/+2).
  - Trap (oasis/mirage) tuning.
  - Configurable track length surfaced in the setup UI.
- **Multiplayer robustness**:
  - Friendlier host-restart / room-timeout UX (rooms currently vanish silently
    after 10 idle minutes).
  - Revisit the 1.2 s polling cadence only if it hurts on real tunnels.
- **Testing**:
  - Use README's "Manual QA Checklist" as the map for the next test additions
    (currently 34 unit tests, all in `src/game/gameLogic.test.ts`).
  - A smoke test for `server.js` endpoints (`/api/rooms`, create/join) — the
    server currently has no automated coverage.
