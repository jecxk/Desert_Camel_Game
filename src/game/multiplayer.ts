import type { DiceRoll, GameState, PlayerId } from '../types/game'
import type { GamePhase } from '../types/game'

export interface RoomPresenceEntry {
  clientId: string
  playerId: PlayerId | null
  // Set when the client explicitly joined as a spectator; null for clients
  // that haven't picked a role yet.
  spectatorName: string | null
  lastSeenAt: number
}

export interface MultiplayerRoomState {
  game: GameState | null
  lastDiceRoll: DiceRoll | null
  version: number
  presence?: RoomPresenceEntry[]
}

export interface MultiplayerRoomSummary {
  id: string
  version: number
  updatedAt: number
  created: boolean
  phase: GamePhase | 'setup'
  playerCount: number
  humanPlayerCount: number
  claimedPlayerCount: number
  spectatorCount: number
  deviceCount: number
  currentPlayerName: string | null
}

const roomPattern = /^[a-z0-9-]{3,32}$/
const localPlayerStoragePrefix = 'desert-camel-race.room-player.v1.'
const spectatorStoragePrefix = 'desert-camel-race.room-spectator.v1.'
const clientIdStorageKey = 'desert-camel-race.client-id.v1'

let fallbackClientId: string | null = null

// Stable per-browser id so the server can tell devices apart for presence.
export function getOrCreateClientId(): string {
  try {
    const existingId = localStorage.getItem(clientIdStorageKey)

    if (existingId) {
      return existingId
    }

    const createdId = `kh-${Math.random().toString(36).slice(2, 10)}`
    localStorage.setItem(clientIdStorageKey, createdId)
    return createdId
  } catch {
    // Keep one id for the session so this device doesn't look like many viewers.
    fallbackClientId ??= `kh-${Math.random().toString(36).slice(2, 10)}`
    return fallbackClientId
  }
}

export function getOnlinePlayerIds(presence: RoomPresenceEntry[]): Set<PlayerId> {
  return new Set(
    presence
      .map((entry) => entry.playerId)
      .filter((playerId): playerId is PlayerId => Boolean(playerId)),
  )
}

export function getSpectatorCount(presence: RoomPresenceEntry[]): number {
  return presence.filter((entry) => !entry.playerId).length
}

// Every connected client that hasn't claimed a player: explicit spectators
// (named) plus clients still picking a role.
export function getSpectatorEntries(presence: RoomPresenceEntry[]): RoomPresenceEntry[] {
  return presence.filter((entry) => !entry.playerId)
}

export function getSpectatorDisplayName(entry: RoomPresenceEntry): string {
  return entry.spectatorName ?? `Khách ${entry.clientId.slice(-4)}`
}

export function getSavedRoomSpectator(roomId: string): boolean {
  try {
    return localStorage.getItem(`${spectatorStoragePrefix}${normalizeRoomId(roomId)}`) === '1'
  } catch {
    return false
  }
}

export function saveRoomSpectator(roomId: string, isSpectator: boolean): void {
  try {
    if (isSpectator) {
      localStorage.setItem(`${spectatorStoragePrefix}${normalizeRoomId(roomId)}`, '1')
    } else {
      localStorage.removeItem(`${spectatorStoragePrefix}${normalizeRoomId(roomId)}`)
    }
  } catch {
    // Spectator preference is a local convenience only.
  }
}

export function normalizeRoomId(roomId: string): string {
  return roomId.trim().toLowerCase()
}

export function isValidRoomId(roomId: string): boolean {
  return roomPattern.test(normalizeRoomId(roomId))
}

export function getRoomIdFromUrl(): string | null {
  const roomId = normalizeRoomId(new URLSearchParams(window.location.search).get('room') ?? '')

  return isValidRoomId(roomId) ? roomId : null
}

export function createRoomId(): string {
  return `ban-${Math.random().toString(36).slice(2, 8)}`
}

export function createRoomUrl(roomId: string): string {
  const url = new URL(window.location.href)
  url.searchParams.set('room', roomId)
  return url.toString()
}

export function getSavedRoomPlayerId(roomId: string): PlayerId | null {
  try {
    return localStorage.getItem(`${localPlayerStoragePrefix}${normalizeRoomId(roomId)}`)
  } catch {
    return null
  }
}

export function saveRoomPlayerId(roomId: string, playerId: PlayerId): void {
  try {
    localStorage.setItem(`${localPlayerStoragePrefix}${normalizeRoomId(roomId)}`, playerId)
  } catch {
    // Player identity is a local convenience; room sync still works without it.
  }
}

export function clearRoomPlayerId(roomId: string): void {
  try {
    localStorage.removeItem(`${localPlayerStoragePrefix}${normalizeRoomId(roomId)}`)
  } catch {
    // Clearing is best-effort.
  }
}

export async function fetchRoomState(
  roomId: string,
  clientId?: string,
  playerId?: PlayerId | null,
  spectatorName?: string | null,
): Promise<MultiplayerRoomState> {
  const query = new URLSearchParams()

  if (clientId) {
    query.set('client', clientId)
    query.set('player', playerId ?? '')
    query.set('spectator', spectatorName ?? '')
  }

  const queryString = query.toString()
  const response = await fetch(
    `/api/rooms/${encodeURIComponent(roomId)}${queryString ? `?${queryString}` : ''}`,
    {
      headers: { Accept: 'application/json' },
    },
  )

  if (!response.ok) {
    throw new Error('Room fetch failed.')
  }

  return response.json() as Promise<MultiplayerRoomState>
}

export async function fetchRoomLobby(): Promise<MultiplayerRoomSummary[]> {
  const response = await fetch('/api/rooms', {
    headers: { Accept: 'application/json' },
  })

  if (!response.ok) {
    throw new Error('Room lobby fetch failed.')
  }

  const payload = (await response.json()) as { rooms?: MultiplayerRoomSummary[] }

  return Array.isArray(payload.rooms) ? payload.rooms : []
}

export async function publishRoomState(
  roomId: string,
  game: GameState,
  lastDiceRoll: DiceRoll | null,
): Promise<MultiplayerRoomState> {
  const response = await fetch(`/api/rooms/${encodeURIComponent(roomId)}`, {
    method: 'PUT',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ game, lastDiceRoll }),
  })

  if (!response.ok) {
    throw new Error('Room publish failed.')
  }

  return response.json() as Promise<MultiplayerRoomState>
}

export async function clearRoomState(roomId: string): Promise<void> {
  await fetch(`/api/rooms/${encodeURIComponent(roomId)}`, { method: 'DELETE' })
}
