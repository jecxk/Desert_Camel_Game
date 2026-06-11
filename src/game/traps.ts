import { addGameLog, advanceToNextPlayer } from './createInitialGame'
import type { BoardTrap, GameState, PlayerId } from '../types/game'

export function getValidTrapSpaces(gameState: GameState, playerId: PlayerId): number[] {
  return gameState.board
    .filter((space) => {
      if (space.index === 0 || space.index === gameState.finishLine) {
        return false
      }

      if (space.camels.length > 0) {
        return false
      }

      // A space is blocked by any trap on it or adjacent to it, except the
      // player's own trap (placing again relocates it).
      return [space.index - 1, space.index, space.index + 1].every((neighborIndex) => {
        const neighborTrap = gameState.board.find((candidate) => candidate.index === neighborIndex)?.trap

        return !neighborTrap || neighborTrap.ownerPlayerId === playerId
      })
    })
    .map((space) => space.index)
}

export function placeTrap(
  gameState: GameState,
  playerId: PlayerId,
  spaceIndex: number,
  effect: BoardTrap['effect'],
): GameState {
  const player = gameState.players.find((candidate) => candidate.id === playerId)

  if (
    gameState.gamePhase !== 'playing' ||
    !player ||
    !getValidTrapSpaces(gameState, playerId).includes(spaceIndex)
  ) {
    return gameState
  }

  const board = gameState.board.map((space) => {
    if (space.index === spaceIndex) {
      return { ...space, trap: { ownerPlayerId: playerId, effect } }
    }

    return space.trap?.ownerPlayerId === playerId ? { ...space, trap: null } : space
  })

  return advanceToNextPlayer(
    addGameLog(
      { ...gameState, board },
      `${player.name} đặt bẫy ${formatTrapEffect(effect)} tại ô ${spaceIndex}.`,
      'movement',
    ),
  )
}

export function formatTrapEffect(effect: BoardTrap['effect']): string {
  return effect === 1 ? 'ốc đảo (+1)' : 'ảo ảnh (-1)'
}
