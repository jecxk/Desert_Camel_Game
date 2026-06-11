# Active backlog

Current state and what's queued. Update this as you pick things up and finish
them. Move finished items to `done.md`.

## In progress

_(nothing yet)_

## Candidate work (pick, combine, or find your own)

- **UI polish** — spacing, color, visual hierarchy on `GameScreen` and the
  modals; make "whose turn / who's leading / what bets are live" instantly clear.
- **Bugs & edge cases** — broken state, wrong keybindings, hot-seat secret-bet
  leaks, stacking/carry edge cases, undo boundaries.
- **Animation & feedback** — dice roll, camel movement, stacking, leg/final
  scoring transitions and progress indicators.
- **AI view & flow** — clearer AI turn hand-offs and decision feedback.
- **Game content/balance** — leg bet pacing, trap (oasis/mirage) tuning,
  configurable track length surfacing in the UI.
- **Tests** — broaden `src/game/*.test.ts` coverage; add cases for traps,
  donkeys, carry-on-stack, and final scoring ordering.
- **Docs** — fix any README/GOAL drift as the app changes.

## Notes / constraints to remember

- Honor all hard constraints in `GOAL.md` (original work, no backend, local only).
- Keep `src/game/` pure and tested; keep rendering in `src/components/`.
