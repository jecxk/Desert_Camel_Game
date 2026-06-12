# Done

Completed work, newest first. One line per shipped change (what + why).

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
