# GOAL — what Desert Camel Race should ultimately feel like

Desert Camel Race is an original browser board game about a chaotic camel race:
stacked racers, dice rolls, reverse-moving donkeys, and risky betting. It is
playable as local hot-seat on one device, or as a self-hosted room from this
machine through a local tunnel such as Cloudflare Tunnel.

## The feel we are chasing

- **Tense and readable.** At a glance a player should know whose turn it is,
  what camel is leading, what bets are live, and what action they can take next.
  Nothing important hides below the fold or behind a click it doesn't need.
- **Tactile and alive.** Dice rolls, camel movement, stacking, and scoring
  should have satisfying motion and feedback — not jarring, not sluggish.
  The 3D board should clarify the race, never obscure it.
- **Chaotic but fair.** Stacking and donkeys create swings; the UI must make
  those swings legible so a surprise feels exciting, not confusing.
- **Hot-seat and friend friendly.** Passing one device between 2–8 players
  should be smooth, and remote friends joining the same hosted room should see
  the same state with clear "your turn" hand-offs and semi-secret final bets
  that don't leak.
- **Forgiving.** One-action undo before game over, a reset confirmation, and a
  save that survives refresh. Mistakes shouldn't end the fun.
- **Self-explanatory.** The in-game How to Play guide and the log should answer
  "what just happened?" and "what can I do?" without external docs.

## Hard constraints (do not violate)

- **Original work only.** Original wording, UI, and simple CSS/SVG/WebGL art.
  Not affiliated with, and must not copy, any commercial board game's assets,
  branding, artwork, icons, or rulebook text. Never introduce trademarked
  names, copied art, or verbatim rules.
- **No hosted backend or accounts.** The default app is a static Vite site with
  `localStorage` persistence. Friend play uses only `server.js`, a local
  in-memory room server run on the host machine and exposed by the host.
- **Self-hosted multiplayer only.** No external database, matchmaking, cloud
  service, or account system. Room state disappears when the local host process
  stops.
- **Stays accessible** on desktop and tablet/mobile widths.

## Core rules the code must honor

- 5 racing camels + 2 reverse-moving donkeys. Donkeys are never ranked and
  cannot win or end the race.
- One die per camel per leg; rolling moves a random available camel 1–3 spaces
  and pays the roller 1 coin.
- Camels stack; moving a lower camel carries everything above it.
- Leg bets pay ticket value for 1st, +1 for 2nd, −1 for 3rd or lower.
- Final winner/loser bets are semi-secret; earlier correct bets score more.
- A leg ends after all 7 dice are rolled; the race ends when a racer reaches or
  passes the finish line.

When a proposed change conflicts with anything above, the constraint wins.
