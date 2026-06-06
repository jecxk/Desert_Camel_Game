import { addGameLog, advanceToNextPlayer } from './createInitialGame'
import { scoreFinalBets } from './finalBetting'
import { hasAnyCamelFinished, moveCamel } from './movement'
import type { DiceRoll, GameState } from '../types/game'

const DICE_VALUES = [1, 2, 3] as const

export function rollDiceForCurrentPlayer(gameState: GameState): {
  gameState: GameState
  diceRoll: DiceRoll | null
} {
  if (gameState.gamePhase !== 'playing' || gameState.availableDice.length === 0) {
    return { gameState, diceRoll: null }
  }

  const currentPlayer = gameState.players[gameState.currentPlayerIndex]
  const camelId = pickRandomItem(gameState.availableDice)
  const value = pickRandomItem(DICE_VALUES)
  const movedState = moveCamel(gameState, camelId, value)
  const rewardedState: GameState = {
    ...movedState,
    players: movedState.players.map((player) =>
      player.id === currentPlayer.id ? { ...player, coins: player.coins + 1 } : player,
    ),
  }
  const camelName = gameState.camels.find((camel) => camel.id === camelId)?.name ?? camelId
  const loggedState = addGameLog(
    rewardedState,
    `${currentPlayer.name} tung xúc xắc ${camelName} được ${value} và nhận 1 xu.`,
    'movement',
  )

  if (hasAnyCamelFinished(loggedState)) {
    return {
      gameState: scoreFinalBets(loggedState),
      diceRoll: { camelId, value },
    }
  }

  if (loggedState.availableDice.length === 0) {
    return {
      gameState: addGameLog(
        {
          ...loggedState,
          gamePhase: 'leg-scoring',
        },
        `Chặng ${loggedState.currentLeg} đã sẵn sàng tính điểm.`,
        'scoring',
      ),
      diceRoll: { camelId, value },
    }
  }

  return {
    gameState: advanceToNextPlayer(loggedState),
    diceRoll: { camelId, value },
  }
}

export function startNextLeg(gameState: GameState): GameState {
  if (gameState.gamePhase !== 'leg-scoring') {
    return gameState
  }

  const allDice = gameState.camels.map((camel) => camel.id)

  return addGameLog(
    {
      ...gameState,
      currentLeg: gameState.currentLeg + 1,
      availableDice: allDice,
      rolledDiceThisLeg: [],
      gamePhase: 'playing',
      camels: gameState.camels.map((camel) => ({
        ...camel,
        hasMovedThisLeg: false,
      })),
    },
    `Chặng ${gameState.currentLeg + 1} bắt đầu. Tất cả xúc xắc đã trở lại tháp.`,
    'system',
  )
}

function pickRandomItem<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)]
}
