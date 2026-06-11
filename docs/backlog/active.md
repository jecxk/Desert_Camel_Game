# Active backlog

Current state and what's queued. Update this as you pick things up and finish
things. Move finished items to `done.md`.

## In progress

_(nothing yet)_

## Candidate work (pick, combine, or find your own)

- **UI polish** — spacing, color, visual hierarchy on `GameScreen` and the
  modals; make "whose turn / who's leading / what bets are live" instantly clear.
- **Animation & feedback** — dice roll, camel movement, stacking, leg/final
  scoring transitions and progress indicators.
- **AI view & flow** — clearer AI turn hand-offs and decision feedback.
- **Game content/balance** — leg bet pacing, trap (oasis/mirage) tuning,
  configurable track length surfacing in the UI.
- **Docs** — fix any README/GOAL drift as the app changes.

## Notes / constraints to remember

- Honor all hard constraints in `GOAL.md` (original work, no backend, local only).
- Keep `src/game/` pure and tested; keep rendering in `src/components/`.
