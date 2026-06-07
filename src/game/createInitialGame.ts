import type {
  BoardSpace,
  Camel,
  CamelId,
  GameLogEntry,
  GameLogCategory,
  GameState,
  LegBetTicket,
  Player,
  PlayerSetup,
} from '../types/game'

const STARTING_COINS = 8
export const DEFAULT_FINISH_LINE = 16

const camelSeeds: Array<Pick<Camel, 'id' | 'name' | 'color' | 'colorClass'>> = [
  { id: 'red', name: 'Đỏ', color: 'Đỏ', colorClass: 'bg-red-500' },
  { id: 'blue', name: 'Xanh Dương', color: 'Xanh Dương', colorClass: 'bg-blue-500' },
  { id: 'green', name: 'Xanh Lá', color: 'Xanh Lá', colorClass: 'bg-green-500' },
  { id: 'yellow', name: 'Vàng', color: 'Vàng', colorClass: 'bg-yellow-400' },
  { id: 'purple', name: 'Tím', color: 'Tím', colorClass: 'bg-purple-500' },
]

export function createInitialCamels(): Camel[] {
  return camelSeeds.map((camel) => ({
    ...camel,
    position: 0,
    stackId: null,
    stackIndex: 0,
    hasMovedThisLeg: false,
  }))
}

export function createInitialBoard(finishLine = DEFAULT_FINISH_LINE): BoardSpace[] {
  const startingStack = camelSeeds.map((camel) => camel.id)

  return Array.from({ length: finishLine + 1 }, (_, index) => ({
    index,
    camels: index === 0 ? startingStack : [],
    trap: null,
  }))
}

export function createInitialLegBetTickets(): LegBetTicket[] {
  return camelSeeds.flatMap((camel) =>
    [5, 3, 2].map((value, index) => ({
      id: `${camel.id}-${value}-${index}`,
      camelId: camel.id,
      value,
      takenByPlayerId: null,
      takenOrder: null,
    })),
  )
}

export function createInitialGameState(
  playerSetups: Array<string | PlayerSetup>,
  finishLine = DEFAULT_FINISH_LINE,
): GameState {
  const players = createPlayers(playerSetups)
  const camels = createInitialCamels()

  return {
    players,
    camels,
    board: createInitialBoard(finishLine),
    currentPlayerIndex: 0,
    currentLeg: 1,
    finishLine,
    availableDice: camels.map((camel) => camel.id),
    rolledDiceThisLeg: [],
    legBetTickets: createInitialLegBetTickets(),
    finalWinnerBets: [],
    finalLoserBets: [],
    gamePhase: 'playing',
    gameLog: createGameLog(`${players.length} người chơi đã vào lều chợ. Cược sắp mở.`),
    lastLegScoringSummary: null,
    finalScoringSummary: null,
    winner: null,
  }
}

export const createInitialGame = createInitialGameState

export function getCamelRanking(gameState: GameState): Camel[] {
  const boardPositionByCamel = new Map<CamelId, number>()

  gameState.board.forEach((space) => {
    space.camels.forEach((camelId) => {
      boardPositionByCamel.set(camelId, space.index)
    })
  })

  // Position decides first. Stack height only breaks ties for horses that are
  // actually members of the same stack; co-located independent horses stay tied.
  return [...gameState.camels].sort((left, right) => {
    const leftPosition = boardPositionByCamel.get(left.id) ?? left.position
    const rightPosition = boardPositionByCamel.get(right.id) ?? right.position

    if (rightPosition !== leftPosition) {
      return rightPosition - leftPosition
    }

    if (left.stackId !== null && left.stackId === right.stackId) {
      return right.stackIndex - left.stackIndex
    }

    return 0
  })
}

export function getLeadingCamel(gameState: GameState): Camel | null {
  return getCamelRanking(gameState)[0] ?? null
}

export function getLastCamel(gameState: GameState): Camel | null {
  const ranking = getCamelRanking(gameState)
  return ranking[ranking.length - 1] ?? null
}

export function getCurrentPlayer(gameState: GameState): Player {
  return gameState.players[gameState.currentPlayerIndex]
}

export function advanceToNextPlayer(gameState: GameState): GameState {
  return {
    ...gameState,
    currentPlayerIndex: (gameState.currentPlayerIndex + 1) % gameState.players.length,
  }
}

export function addGameLog(
  gameState: GameState,
  message: string,
  category: GameLogCategory = 'system',
): GameState {
  return {
    ...gameState,
    gameLog: [...gameState.gameLog, createGameLogEntry(message, gameState.gameLog.length, category)],
  }
}

function createPlayers(playerSetups: Array<string | PlayerSetup>): Player[] {
  return playerSetups.map((setup, index) => ({
    id: `player-${index + 1}`,
    name: typeof setup === 'string' ? setup : setup.name,
    isAI: typeof setup === 'string' ? false : setup.isAI,
    coins: STARTING_COINS,
    legBets: [],
    finalWinnerBets: [],
    finalLoserBets: [],
  }))
}

function createGameLog(message: string): GameLogEntry[] {
  return [createGameLogEntry(message, 0, 'system')]
}

function createGameLogEntry(
  message: string,
  turn: number,
  category: GameLogCategory,
): GameLogEntry {
  return {
    id: `log-${Date.now()}-${turn}`,
    turn,
    category,
    timestamp: Date.now(),
    text: message,
  }
}
