import { createServer } from 'node:http'
import { createReadStream, existsSync } from 'node:fs'
import { extname, join, resolve } from 'node:path'

const port = Number(process.env.PORT ?? 4173)
const distDir = resolve('dist')
const rooms = new Map()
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

  if (url.pathname.startsWith('/api/rooms/')) {
    await handleRoomRequest(request, response, decodeURIComponent(url.pathname.slice('/api/rooms/'.length)))
    return
  }

  await serveStatic(url.pathname, response)
})

server.listen(port, '127.0.0.1', () => {
  console.log(`Desert Camel Race multiplayer host: http://127.0.0.1:${port}`)
  console.log(`Cloudflare tunnel: cloudflared tunnel --url http://127.0.0.1:${port}`)
})

async function handleRoomRequest(request, response, roomId) {
  if (!isValidRoomId(roomId)) {
    sendJson(response, 400, { error: 'Invalid room id.' })
    return
  }

  if (request.method === 'GET') {
    sendJson(response, 200, rooms.get(roomId) ?? { game: null, lastDiceRoll: null, version: 0 })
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
    sendJson(response, 200, nextRoom)
    return
  }

  if (request.method === 'DELETE') {
    rooms.delete(roomId)
    sendJson(response, 200, { game: null, lastDiceRoll: null, version: 0 })
    return
  }

  response.writeHead(405).end()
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
