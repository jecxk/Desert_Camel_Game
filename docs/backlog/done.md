# Done

Completed work, newest first. One line per shipped change (what + why).

- Restructured agent docs for cross-session development — root `AGENTS.md`
  rewritten (current state, gotchas, common tasks, handoff rules); added
  `docs/agent/` (index + continuity + dated notices), `docs/decisions/` ADRs,
  `roadmap.md`/`parking-lot.md` split from the backlog, subtree `AGENTS.md` for
  `src/game/` and `src/components/`, and the `prompt/improve.md`
  autonomous-session prompt.
- Automated leg scoring — rolling the seventh die now scores current leg bets,
  resets dice/tickets for the next leg, and removes the manual scoring button
  from the main action flow.
- Fixed spectator room logic — spectators can no longer publish/reset/continue
  room state, AI driving ignores spectators, and lobby counts only explicit viewers.
- Redesigned the setup/map creation screen as a dense app shell — settings,
  player seats, and online rooms now use the full viewport and match the game UI.
- Added a self-hosted room lobby — the local host now lists active rooms, and the
  setup screen lets players create, refresh, join, or watch rooms from the lobby.
- Fixed AI turns under room identity gating — AI actions now advance as system
  actions instead of requiring the local browser to be the AI player.
- Added a dedicated spectator button for room play — setup and in-game identity
  panels now let a browser explicitly watch without claiming a player slot.
- Removed visible spectator role controls from room play — setup and in-game
  identity UI now push every connected browser to claim an ordered player slot.
- Added pre-game player slot selection for room play — each browser can claim
  Player 1, Player 2, etc. during setup so turn order is clear before start.
- Expanded the README hosting guide — added Cloudflare command order, room
  creation/join steps, player selection, and `EADDRINUSE` troubleshooting.
- Added per-browser player identity for room play — each device chooses a
  player in the game screen, stores that choice locally per room, and can only
  act when that player is taking a turn.
- Added room-code joining on the setup screen — players can create a
  self-hosted room, share the full link, or paste the room code to join.
- Tightened self-hosted friend-play setup — `npm run host` now builds before
  serving, README documents the Cloudflare Tunnel flow, GOAL reflects
  self-hosted in-memory rooms, and room JSON payloads are capped.
- Added free local-tunnel multiplayer rooms — `npm run host` serves the built app
  plus in-memory shared room state, and the setup screen can create/copy room
  links for Cloudflare Tunnel play.
- Removed dead `finalBetConfirmation` state in `GameScreen.tsx` — the confirmation
  was set and then the modal closed immediately, so it was never rendered. Removed
  the unused state and the now-unused `formatFinalBetType` helper.
- Added `aria-modal` and `aria-labelledby` to the `Modal` component — all modals
  (final bet, leg summary, rules) now announce themselves correctly to screen readers.
- Added `id` prop to `Panel` component and wired leg-bet action button to scroll
  smoothly into the BettingMarket panel — improves UX when the board is tall.
- Added 2 new unit tests: donkey carrying a whole stack (3 camels), and mixed
  correct/incorrect final bets with 4 players. Test suite now at 31 tests.
- Fixed React 19 lint error in `GameScreen.tsx` — `trapPickRef` was updated during
  render, causing `Cannot update ref during render`. Moved to `useLayoutEffect`.
- Fixed stacking bug when a camel group lands on multiple independent camels —
  only the top camel was being added to the stack; now all destination camels are
  merged into the new stack. Covered with new unit test.
- Fixed leg bet action button UI inconsistency — `disabled` was hardcoded to
  `true` instead of `!canAct`, making the button always unresponsive even when
  it should be clickable.
- Added 3 new unit tests: independent-camel stacking, oasis trap (+1), and
  mirage trap (−1). Test suite now at 29 tests.
- Redesigned `BettingMarket` leg betting cards — replaced the messy absolute-positioned card stack with a clean vertical layout: one prominent action button for the top ticket, remaining tickets shown as small badges, wider cards (4 columns on 2xl), removed redundant "cược dẫn đầu" label, and eliminated all text overlap.
- Set up autonomous iteration scaffolding: `GOAL.md`, `AGENTS.md`,
  `scripts/verify.sh`, backlog docs, and the `/iterate` command.
