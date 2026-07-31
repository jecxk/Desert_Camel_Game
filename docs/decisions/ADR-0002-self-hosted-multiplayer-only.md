# ADR-0002 — Self-hosted multiplayer only: no hosted backend

Date: 2026-08-01 · Status: accepted (matches GOAL.md hard constraint)

## Decision

The app is a static Vite site with `localStorage` persistence. Friend play is
served by `server.js` — a single-file, in-memory HTTP server run on the host
machine and exposed via Cloudflare Tunnel or similar. No external database, no
matchmaking, no accounts, no cloud state. Room state dies with the host process.

## Consequences

- `server.js` stays a single dependency-free file; no server-side persistence
  or auth code to maintain.
- Rooms vanish when the host stops — README documents this as expected
  behavior, not a bug.
- Multiplayer sync is polling-based (~1.2 s); contract changes must stay
  backward compatible (see the room-server contract notice).
- Any feature that requires accounts or durable cloud rooms is out of scope by
  definition — don't design toward it.
