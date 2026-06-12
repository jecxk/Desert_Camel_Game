import type { DiceRoll, GameState } from '../types/game'

export interface MultiplayerRoomState {
  game: GameState | null
  lastDiceRoll: DiceRoll | null
  version: number
}

const roomPattern = /^[a-z0-9-]{3,32}$/

export function getRoomIdFromUrl(): string | null {
  const roomId = new URLSearchParams(window.location.search).get('room')?.trim().toLowerCase() ?? ''

  return roomPattern.test(roomId) ? roomId : null
}

export function createRoomId(): string {
  return `ban-${Math.random().toString(36).slice(2, 8)}`
}

export function createRoomUrl(roomId: string): string {
  const url = new URL(window.location.href)
  url.searchParams.set('room', roomId)
  return url.toString()
}

export async function fetchRoomState(roomId: string): Promise<MultiplayerRoomState> {
  const response = await fetch(`/api/rooms/${encodeURIComponent(roomId)}`, {
    headers: { Accept: 'application/json' },
  })

  if (!response.ok) {
    throw new Error('Room fetch failed.')
  }

  return response.json() as Promise<MultiplayerRoomState>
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
