# Room server contract — do not break silently

- **Status**: active
- **Scope**: `server.js` + `src/game/multiplayer.ts` + room UI in
  `GameScreen.tsx` / `HomeScreen.tsx`
- **Related**: `server.js` (room map, `presenceTtlMs`, `roomIdleTtlMs`,
  `maxJsonBodyBytes`), `src/game/multiplayer.ts`, README "Host A Room For Friends"
- **Why it matters**: rooms are in-memory and clients poll; any contract change
  breaks every connected friend silently, and debugging over a tunnel is slow.
- **Required behavior**:
  - Clients poll room state roughly every 1.2 s (`GET /api/rooms/:id`).
  - Presence entries expire after 8 s (`presenceTtlMs`); rooms idle longer than
    10 min (`roomIdleTtlMs`) are deleted from the list.
  - Request bodies are capped at 1 MB (`maxJsonBodyBytes`); room JSON stays small.
  - Room ids match `/^[a-z0-9-]{3,32}$/`; browser storage keys use the
    `desert-camel-race.<...>.v1.` namespace.
  - No external services: no database, no matchmaking, no accounts.
- **Revisit when**: `server.js` moves off polling (WebSocket/SSE), rooms become
  durable, or the 1.2 s cadence changes.
