import { createServer } from 'node:http'
import { createReadStream, existsSync } from 'node:fs'
import { extname, join, resolve } from 'node:path'

const port = Number(process.env.PORT ?? 4173)
const distDir = resolve('dist')
const rooms = new Map()
// roomId -> Map(clientId -> { playerId, spectatorName, lastSeenAt }); clients poll every ~1.2s
const presenceByRoom = new Map()
// roomId -> timestamp of the last heartbeat or state update
const lastActivityByRoom = new Map()
const presenceTtlMs = 8_000
// Rooms with no connected client for this long are deleted
const roomIdleTtlMs = 10 * 60_000
const maxJsonBodyBytes = 1_000_000

const contentTypes = new Map([
  ['.css', 'text/css; charset=utf-8'],
  ['.html', 'text/html; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.png', 'image/png'],
  ['.svg', 'image/svg+xml'],
  ['.webp', 'image/webp'],
])

const server = createServer(async (request, response) => {
  const url = new URL(request.url ?? '/', `http://${request.headers.host ?? 'localhost'}`)

  if (url.pathname === '/api/rooms') {
    await handleRoomListRequest(request, response)
    return
  }

  if (url.pathname.startsWith('/api/rooms/')) {
    await handleRoomRequest(request, response, decodeURIComponent(url.pathname.slice('/api/rooms/'.length)), url)
    return
  }

  await serveStatic(url.pathname, response)
})

server.listen(port, '127.0.0.1', () => {
  console.log(`Desert Camel Race multiplayer host: http://127.0.0.1:${port}`)
  console.log(`Cloudflare tunnel: cloudflared tunnel --url http://127.0.0.1:${port}`)
})

async function handleRoomListRequest(request, response) {
  if (request.method !== 'GET') {
    response.writeHead(405).end()
    return
  }

  sendJson(response, 200, { rooms: getRoomSummaries() })
}

async function handleRoomRequest(request, response, roomId, url) {
  if (!isValidRoomId(roomId)) {
    sendJson(response, 400, { error: 'Invalid room id.' })
    return
  }

  if (request.method === 'GET') {
    recordPresence(
      roomId,
      url.searchParams.get('client'),
      url.searchParams.get('player'),
      url.searchParams.get('spectator'),
    )

    const roomState = rooms.get(roomId) ?? { game: null, lastDiceRoll: null, version: 0 }

    sendJson(response, 200, { ...roomState, presence: getRoomPresence(roomId) })
    return
  }

  if (request.method === 'PUT') {
    const body = await readJsonBody(request)

    if (!body || typeof body !== 'object' || !('game' in body)) {
      sendJson(response, 400, { error: 'Missing game state.' })
      return
    }

    const currentRoom = rooms.get(roomId)
    const nextRoom = {
      game: body.game,
      lastDiceRoll: body.lastDiceRoll ?? null,
      version: (currentRoom?.version ?? 0) + 1,
      updatedAt: Date.now(),
    }

    rooms.set(roomId, nextRoom)
    lastActivityByRoom.set(roomId, Date.now())
    sendJson(response, 200, nextRoom)
    return
  }

  if (request.method === 'DELETE') {
    rooms.delete(roomId)
    lastActivityByRoom.delete(roomId)
    sendJson(response, 200, { game: null, lastDiceRoll: null, version: 0 })
    return
  }

  response.writeHead(405).end()
}

function getRoomSummaries() {
  const roomIds = new Set([...rooms.keys(), ...presenceByRoom.keys()])

  return [...roomIds]
    .map((roomId) => {
      const roomState = rooms.get(roomId) ?? { game: null, lastDiceRoll: null, version: 0 }
      const presence = getRoomPresence(roomId)
      const game = roomState.game
      const humanPlayers = Array.isArray(game?.players)
        ? game.players.filter((player) => !player.isAI)
        : []
      const claimedPlayerIds = new Set(
        presence
          .map((entry) => entry.playerId)
          .filter((playerId) => Boolean(playerId)),
      )
      const spectatorCount = presence.filter((entry) => !entry.playerId && entry.spectatorName).length
      const updatedAt = roomState.updatedAt ?? lastActivityByRoom.get(roomId) ?? Date.now()

      return {
        id: roomId,
        version: roomState.version,
        updatedAt,
        created: Boolean(game),
        phase: game?.gamePhase ?? 'setup',
        playerCount: Array.isArray(game?.players) ? game.players.length : 0,
        humanPlayerCount: humanPlayers.length,
        claimedPlayerCount: humanPlayers.filter((player) => claimedPlayerIds.has(player.id)).length,
        spectatorCount,
        deviceCount: presence.length,
        currentPlayerName:
          game?.players?.[game.currentPlayerIndex]?.name && game?.gamePhase === 'playing'
            ? game.players[game.currentPlayerIndex].name
            : null,
      }
    })
    .sort((left, right) => right.updatedAt - left.updatedAt)
}

async function serveStatic(pathname, response) {
  const normalizedPath = pathname === '/' ? '/index.html' : pathname
  const filePath = resolve(join(distDir, normalizedPath))
  const safePath = filePath.startsWith(distDir) ? filePath : join(distDir, 'index.html')
  const targetPath = existsSync(safePath) ? safePath : join(distDir, 'index.html')
  const contentType = contentTypes.get(extname(targetPath)) ?? 'application/octet-stream'

  try {
    response.writeHead(200, { 'Content-Type': contentType })
    createReadStream(targetPath).pipe(response)
  } catch {
    response.writeHead(404).end('Not found')
  }
}

function sendJson(response, statusCode, value) {
  response.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' })
  response.end(JSON.stringify(value))
}

function readJsonBody(request) {
  return new Promise((resolveBody) => {
    let rawBody = ''
    let byteLength = 0
    let isTooLarge = false

    request.setEncoding('utf8')
    request.on('data', (chunk) => {
      byteLength += Buffer.byteLength(chunk)

      if (byteLength > maxJsonBodyBytes) {
        isTooLarge = true
        return
      }

      if (!isTooLarge) {
        rawBody += chunk
      }
    })
    request.on('end', () => {
      if (isTooLarge) {
        resolveBody(null)
        return
      }

      try {
        resolveBody(JSON.parse(rawBody))
      } catch {
        resolveBody(null)
      }
    })
    request.on('error', () => resolveBody(null))
  })
}

function isValidRoomId(roomId) {
  return /^[a-z0-9-]{3,32}$/.test(roomId)
}

function recordPresence(roomId, clientId, playerId, spectatorName) {
  if (typeof clientId !== 'string' || !/^[a-z0-9-]{3,64}$/i.test(clientId)) {
    return
  }

  const roomPresence = presenceByRoom.get(roomId) ?? new Map()
  const safePlayerId =
    typeof playerId === 'string' && playerId.length > 0 && playerId.length <= 64 ? playerId : null
  const safeSpectatorName =
    !safePlayerId && typeof spectatorName === 'string' && spectatorName.trim().length > 0
      ? spectatorName.trim().slice(0, 24)
      : null

  roomPresence.set(clientId, {
    playerId: safePlayerId,
    spectatorName: safeSpectatorName,
    lastSeenAt: Date.now(),
  })
  presenceByRoom.set(roomId, roomPresence)
  lastActivityByRoom.set(roomId, Date.now())
}

function getRoomPresence(roomId) {
  const roomPresence = presenceByRoom.get(roomId)

  if (!roomPresence) {
    return []
  }

  const cutoff = Date.now() - presenceTtlMs

  for (const [clientId, entry] of roomPresence) {
    if (entry.lastSeenAt < cutoff) {
      roomPresence.delete(clientId)
    }
  }

  return [...roomPresence.entries()].map(([clientId, entry]) => ({
    clientId,
    playerId: entry.playerId,
    spectatorName: entry.spectatorName,
    lastSeenAt: entry.lastSeenAt,
  }))
}

// Reclaim rooms abandoned by every player and spectator.
function sweepIdleRooms() {
  const cutoff = Date.now() - roomIdleTtlMs
  const roomIds = new Set([...rooms.keys(), ...presenceByRoom.keys()])

  for (const roomId of roomIds) {
    const hasLiveClients = getRoomPresence(roomId).length > 0
    const lastActivity = lastActivityByRoom.get(roomId) ?? 0

    if (!hasLiveClients && lastActivity < cutoff) {
      rooms.delete(roomId)
      presenceByRoom.delete(roomId)
      lastActivityByRoom.delete(roomId)
      console.log(`Room ${roomId} removed after ${Math.round(roomIdleTtlMs / 60_000)} minutes with no one present.`)
    }
  }
}

setInterval(sweepIdleRooms, 60_000).unref()
