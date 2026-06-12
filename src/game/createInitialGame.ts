import type {
  BoardSpace,
  Camel,
  CamelId,
  GameLogEntry,
  GameLogCategory,
  GameState,
  LegBetTicket,
  MapId,
  Player,
  PlayerSetup,
  RacingCamel,
  RacingCamelId,
} from '../types/game'
import { DEFAULT_MAP_ID } from './maps'

const STARTING_COINS = 8
export const DEFAULT_FINISH_LINE = 16

export const RACING_CAMEL_IDS: RacingCamelId[] = ['red', 'blue', 'green', 'yellow', 'purple']
export const DONKEY_IDS: CamelId[] = ['donkey-black', 'donkey-white']
export const ALL_CAMEL_IDS: CamelId[] = [...RACING_CAMEL_IDS, ...DONKEY_IDS]

export function isRacingCamel(camel: Camel): camel is RacingCamel {
  return camel.kind === 'racer'
}

const camelSeeds: Array<
  Pick<Camel, 'id' | 'kind' | 'name' | 'color' | 'colorClass'>
> = [
  { id: 'red', kind: 'racer', name: 'Đỏ', color: 'Đỏ', colorClass: 'bg-red-500' },
  { id: 'blue', kind: 'racer', name: 'Xanh Dương', color: 'Xanh Dương', colorClass: 'bg-blue-500' },
  { id: 'green', kind: 'racer', name: 'Xanh Lá', color: 'Xanh Lá', colorClass: 'bg-green-500' },
  { id: 'yellow', kind: 'racer', name: 'Vàng', color: 'Vàng', colorClass: 'bg-yellow-400' },
  { id: 'purple', kind: 'racer', name: 'Tím', color: 'Tím', colorClass: 'bg-purple-500' },
  { id: 'donkey-black', kind: 'donkey', name: 'Lừa Đen', color: 'Đen', colorClass: 'bg-stone-900' },
  { id: 'donkey-white', kind: 'donkey', name: 'Lừa Trắng', color: 'Trắng', colorClass: 'bg-stone-100' },
]

export function createInitialCamels(finishLine = DEFAULT_FINISH_LINE): Camel[] {
  return camelSeeds.map((camel) => ({
    ...camel,
    position: camel.kind === 'donkey' ? finishLine : 0,
    stackId: null,
    stackIndex: 0,
    hasMovedThisLeg: false,
  }))
}

export function createInitialBoard(finishLine = DEFAULT_FINISH_LINE): BoardSpace[] {
  const startingRacers = camelSeeds.filter((camel) => camel.kind === 'racer').map((camel) => camel.id)
  const startingDonkeys = camelSeeds.filter((camel) => camel.kind === 'donkey').map((camel) => camel.id)

  return Array.from({ length: finishLine + 1 }, (_, index) => ({
    index,
    camels: index === 0 ? startingRacers : index === finishLine ? startingDonkeys : [],
    trap: null,
  }))
}

export function createInitialLegBetTickets(): LegBetTicket[] {
  return camelSeeds.filter((camel): camel is typeof camel & { id: RacingCamelId; kind: 'racer' } => camel.kind === 'racer').flatMap((camel) =>
    [5, 3, 2, 2, 2].map((value, index) => ({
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
  mapId: MapId = DEFAULT_MAP_ID,
): GameState {
  const players = createPlayers(playerSetups)
  const camels = createInitialCamels(finishLine)

  return {
    players,
    camels,
    board: createInitialBoard(finishLine),
    currentPlayerIndex: 0,
    currentLeg: 1,
    finishLine,
    mapId,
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

export function getCamelRanking(gameState: GameState): RacingCamel[] {
  const boardPositionByCamel = new Map<CamelId, number>()

  gameState.board.forEach((space) => {
    space.camels.forEach((camelId) => {
      boardPositionByCamel.set(camelId, space.index)
    })
  })

  // Position decides first. Stack height only breaks ties for horses that are
  // actually members of the same stack; co-located independent horses stay tied.
  return gameState.camels.filter(isRacingCamel).sort((left, right) => {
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
