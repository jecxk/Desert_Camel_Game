# Desert Camel Race

Desert Camel Race is an original local multiplayer browser board game about a chaotic camel race, stacked racers, dice rolls, and risky betting. It runs entirely in the browser with no backend.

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

The app is a static Vite site. There are no server routes and no backend. Save/load uses browser `localStorage`, so saved games stay on the same browser/device.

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

- Games are local to one browser/device.
- AI uses lightweight heuristics, not deep simulation.
- Undo supports only the previous action.
- Final game-over states intentionally disable undo.
