# Desert Camel Race

Desert Camel Race is an original browser board game about a chaotic camel race, stacked racers, dice rolls, and risky betting. It supports local hot-seat play and self-hosted friend play from your machine through a local tunnel.

This project uses original wording, UI, and simple CSS/SVG artwork. It is not affiliated with, endorsed by, or based on the official assets, branding, artwork, icons, or rulebook text of any commercial board game.

## Features

- Local hot-seat play for 2-8 players.
- Optional AI players that take turns automatically.
- Camel race board with stack-aware movement.
- Dice system with one die per camel per leg.
- Leg betting with +5, +3, and +2 tickets.
- Semi-secret final winner and final loser bets.
- Automatic leg scoring and final scoring.
- Save/load with `localStorage`.
- One-action undo before final game over.
- Reset confirmation.
- Game log with timestamps and filters.
- In-game How to Play guide.
- Responsive layout for desktop and tablet/mobile widths.
- Self-hosted room lobby and room links for friends through Cloudflare Tunnel or another local tunnel.

## Tech Stack

- React
- Vite
- TypeScript
- Tailwind CSS
- Vitest

## Install

```bash
npm install
```

## Run Locally

```bash
npm run dev
```

Open the local URL printed by Vite, usually:

```text
http://localhost:5173/
```

## Test

```bash
npm test
```

## Build

```bash
npm run build
```

The static production files are written to `dist/`.

## Preview Production Build

```bash
npm run preview
```

## Host A Room For Friends

Use this when you want to run the game on this machine and share it through Cloudflare Tunnel. Your computer is the host, so keep both terminal commands running while everyone plays.

### 1. Start The Local Host

From this project folder, run:


```bash
npm run host
```

This builds the latest app and serves it at:

```text
http://127.0.0.1:4173/
```

Leave this terminal open.

### 2. Start Cloudflare Tunnel

In a second terminal, run:

```bash
cloudflared tunnel --url http://127.0.0.1:4173
```

Cloudflare prints an HTTPS URL, usually ending in:

```text
.trycloudflare.com
```

Open that Cloudflare URL in your browser. Do not create the room from `127.0.0.1` if friends need to join, because a `127.0.0.1` room link only works on your own machine.

### 3. Use The Room Lobby

The setup screen has a **Phòng chơi online** panel with a **Sảnh phòng** lobby.
The lobby lists active rooms from this local host process only. There is no
public matchmaking, account system, or external database.

To host a new room:

1. Open the Cloudflare URL.
2. Choose **Tạo phòng mới**.
3. Choose **Sao chép** if you want to send a direct room link.
4. Or tell friends to open the same Cloudflare URL and choose your room in **Sảnh phòng**.

Friends can join either way:

- Open the full room link you sent.
- Open the Cloudflare URL, find the room in **Sảnh phòng**, then choose **Vào chơi**.
- Paste the room code into **Nhập mã phòng**, then choose **Vào phòng**.
- Choose **Vào xem** or **Tôi chỉ xem** to join as a spectator without claiming a player seat.

### 4. Pick Each Player

Before starting from the setup screen, each non-spectator browser must choose an
ordered player slot with **Tôi là người chơi này**. The order matters: Player 1
takes the first turn, Player 2 takes the second turn, and so on. A claimed seat
is shown to other devices as unavailable.

After the game starts, players can still confirm or change their local seat under
**Bạn là ai?** in the game screen. Actions are enabled only when that selected
player is taking the current turn. Spectators can watch the shared room state but
cannot start the game or take actions.

Room state is held in memory by `server.js`. Keep `npm run host` running while you play. If you stop it, active rooms are cleared. There are no accounts, database, or public matchmaking.

### Troubleshooting

If `npm run host` fails with `EADDRINUSE` or says port `4173` is already in use, another host process is already running. Find it:

```bash
lsof -nP -iTCP:4173 -sTCP:LISTEN
```

Then stop the listed PID:

```bash
kill <PID>
```

After that, run `npm run host` again.

## How to Play

The goal is to finish with the most coins.

On your turn, choose one action:

- Roll a die.
- Take a leg bet.
- Bet on the final winner.
- Bet on the final loser.

Rolling dice moves a random available camel 1-3 spaces. Each camel moves once per leg, and the player who rolls gains 1 coin.

Camels can stack. If a lower camel moves, it carries every camel above it. Camels below the moving camel stay behind. This means a camel that looks safe can suddenly be carried forward or left behind.

Leg bets predict which camel will lead when the current leg ends. A first-place result pays the ticket value, second place pays +1, and third or lower loses 1 coin.

Final winner and final loser bets are semi-secret until the race ends. Earlier correct final bets score more coins. Incorrect final bets lose 1 coin.

A leg ends after all seven dice have been rolled: five racing camels and two reverse-moving donkeys. Donkeys are not ranked and cannot end or win the race. The race ends when a racing camel reaches or passes the finish line.

## Static Deployment

The browser app can still be deployed as a static Vite site for hot-seat play. Save/load uses browser `localStorage`, so saved games stay on the same browser/device. Friend room links require running `server.js`; static hosts alone cannot sync room state.

The default Vite `base` setting is suitable for root-domain deployments. For subpath deployments, such as `https://username.github.io/repo-name/`, set `base` in `vite.config.ts` before building.

### Vercel

- Build command: `npm run build`
- Output directory: `dist`
- Framework preset: Vite

### Netlify

- Build command: `npm run build`
- Publish directory: `dist`

### GitHub Pages

For a project page hosted at `/repository-name/`, update `vite.config.ts`:

```ts
export default defineConfig({
  base: '/repository-name/',
  plugins: [react(), tailwindcss()],
})
```

Then run:

```bash
npm run build
```

Deploy the `dist/` folder using your preferred GitHub Pages workflow.

## Manual QA Checklist

- Start game with 2 players.
- Start game with 8 players.
- Play a human-only game.
- Play a mixed human + AI game.
- Roll dice.
- Confirm camel stacking and carried movement.
- Take leg bets.
- Score a leg.
- Place final winner bets.
- Place final loser bets.
- Finish a race.
- Review final scoring.
- Reset the game.
- Refresh and continue a saved game.
- Undo the previous action before game over.

## Known Limitations

- Static deployments are local to one browser/device unless `server.js` is running somewhere you control.
- Self-hosted online rooms are in-memory and reset when the host process stops.
- AI uses lightweight heuristics, not deep simulation.
- Undo supports only the previous action.
- Final game-over states intentionally disable undo.
