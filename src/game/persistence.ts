import type {
  CamelId,
  GameLogCategory,
  GameLogEntry,
  GamePhase,
  GameState,
  Player,
} from '../types/game'
import { ALL_CAMEL_IDS, createInitialCamels } from './createInitialGame'
import { DEFAULT_MAP_ID, isMapId } from './maps'

export const SAVED_GAME_STORAGE_KEY = 'desert-camel-race.saved-game.v1'

const validCamelIds = new Set<CamelId>(ALL_CAMEL_IDS)
const validGamePhases = new Set<GamePhase>([
  'setup',
  'playing',
  'leg-scoring',
  'final-scoring',
  'game-over',
])
const validLogCategories = new Set<GameLogCategory>(['movement', 'bets', 'scoring', 'system'])

export function saveGameState(gameState: GameState): void {
  try {
    localStorage.setItem(SAVED_GAME_STORAGE_KEY, JSON.stringify(gameState))
  } catch {
    // Saving should never interrupt a local hot-seat game.
  }
}

export function loadSavedGameState(): GameState | null {
  try {
    const rawValue = localStorage.getItem(SAVED_GAME_STORAGE_KEY)

    if (!rawValue) {
      return null
    }

    return hydrateGameState(JSON.parse(rawValue))
  } catch {
    clearSavedGameState()
    return null
  }
}

export function clearSavedGameState(): void {
  try {
    localStorage.removeItem(SAVED_GAME_STORAGE_KEY)
  } catch {
    // Clearing is best-effort; ignore private browsing or quota oddities.
  }
}

export function hasSavedGameState(): boolean {
  return loadSavedGameState() !== null
}

// Also used to sanitize multiplayer room states, which may have been published
// by an older client (e.g. missing mapId).
export function hydrateGameState(value: unknown): GameState | null {
  if (!isRecord(value)) {
    return null
  }

  if (
    !Array.isArray(value.players) ||
    !Array.isArray(value.camels) ||
    !Array.isArray(value.board) ||
    !Array.isArray(value.availableDice) ||
    !Array.isArray(value.rolledDiceThisLeg) ||
    !Array.isArray(value.legBetTickets) ||
    !Array.isArray(value.finalWinnerBets) ||
    !Array.isArray(value.finalLoserBets) ||
    !validGamePhases.has(value.gamePhase as GamePhase)
  ) {
    return null
  }

  const players = hydratePlayers(value.players)
  const gameLog = hydrateGameLog(Array.isArray(value.gameLog) ? value.gameLog : [])

  if (!players || !value.camels.every((camel) => isRecord(camel) && validCamelIds.has(camel.id as CamelId))) {
    return null
  }
  const baseGame = value as unknown as GameState
  const initialEntities = createInitialCamels(baseGame.finishLine)
  const camelMetadata = new Map(initialEntities.map((camel) => [camel.id, camel]))
  const legacyStackByCamel = inferLegacyStacks(baseGame)
  const savedCamelIds = new Set(baseGame.camels.map((camel) => camel.id))
  const missingEntities = initialEntities.filter((camel) => !savedCamelIds.has(camel.id))
  const camels = [
    ...baseGame.camels.map((camel) => ({
      ...camel,
      ...(camelMetadata.get(camel.id) ?? {}),
      position: camel.position,
      stackId: typeof camel.stackId === 'string' ? camel.stackId : legacyStackByCamel.get(camel.id)?.stackId ?? null,
      stackIndex:
        typeof camel.stackId === 'string'
          ? camel.stackIndex
          : legacyStackByCamel.get(camel.id)?.stackIndex ?? 0,
      hasMovedThisLeg: camel.hasMovedThisLeg,
    })),
    ...missingEntities,
  ]
  const board = baseGame.board.map((space) =>
    space.index === baseGame.finishLine
      ? {
          ...space,
          camels: [
            ...space.camels,
            ...missingEntities
              .filter((camel) => camel.position === baseGame.finishLine)
              .map((camel) => camel.id),
          ],
        }
      : space,
  )
  const availableDice = [
    ...baseGame.availableDice,
    ...missingEntities
      .filter(
        (camel) =>
          baseGame.gamePhase === 'playing' &&
          !baseGame.rolledDiceThisLeg.some((roll) => roll.camelId === camel.id),
      )
      .map((camel) => camel.id),
  ]

  return {
    ...baseGame,
    players,
    camels,
    board,
    availableDice,
    gameLog,
    mapId: isMapId(value.mapId) ? value.mapId : DEFAULT_MAP_ID,
    lastLegScoringSummary: isRecord(value.lastLegScoringSummary) ? baseGame.lastLegScoringSummary : null,
    finalScoringSummary: isRecord(value.finalScoringSummary) ? baseGame.finalScoringSummary : null,
    winner: isRecord(value.winner) ? baseGame.winner : null,
  }
}

function inferLegacyStacks(gameState: GameState): Map<CamelId, { stackId: string; stackIndex: number }> {
  const stacks = new Map<CamelId, { stackId: string; stackIndex: number }>()

  gameState.board.forEach((space) => {
    if (space.index === 0 || space.camels.length < 2) {
      return
    }

    space.camels.forEach((camelId, stackIndex) => {
      stacks.set(camelId, {
        stackId: `legacy-stack-${space.index}`,
        stackIndex,
      })
    })
  })

  return stacks
}

function hydratePlayers(value: unknown[]): Player[] | null {
  const players: Player[] = []

  for (const player of value) {
    if (!isRecord(player) || typeof player.id !== 'string') {
      return null
    }

    players.push({
      ...(player as unknown as Player),
      isAI: typeof player.isAI === 'boolean' ? player.isAI : false,
      legBets: Array.isArray(player.legBets) ? player.legBets : [],
      finalWinnerBets: Array.isArray(player.finalWinnerBets) ? player.finalWinnerBets : [],
      finalLoserBets: Array.isArray(player.finalLoserBets) ? player.finalLoserBets : [],
    })
  }

  return players
}

function hydrateGameLog(value: unknown[]): GameLogEntry[] {
  return value
    .filter((entry): entry is Record<string, unknown> => isRecord(entry) && typeof entry.text === 'string')
    .map((entry, index) => {
      const text = translateLegacyLogText(entry.text as string)

      return {
        id: typeof entry.id === 'string' ? entry.id : `loaded-log-${index}`,
        turn: typeof entry.turn === 'number' ? entry.turn : index,
        timestamp: typeof entry.timestamp === 'number' ? entry.timestamp : Date.now(),
        category: validLogCategories.has(entry.category as GameLogCategory)
          ? (entry.category as GameLogCategory)
          : inferLogCategory(text),
        text,
      }
    })
}

function inferLogCategory(text: string): GameLogCategory {
  const lowerText = text.toLowerCase()

  if (
    lowerText.includes('moved') ||
    lowerText.includes('rolled') ||
    lowerText.includes('đi') ||
    lowerText.includes('tung')
  ) {
    return 'movement'
  }

  if (lowerText.includes('bet') || lowerText.includes('ticket') || lowerText.includes('cược') || lowerText.includes('vé')) {
    return 'bets'
  }

  if (lowerText.includes('scor') || lowerText.includes('wins the game') || lowerText.includes('tính điểm') || lowerText.includes('thắng ván')) {
    return 'scoring'
  }

  return 'system'
}

function translateLegacyLogText(text: string): string {
  return text
    .replaceAll('Red', 'Đỏ')
    .replaceAll('Blue', 'Xanh Dương')
    .replaceAll('Green', 'Xanh Lá')
    .replaceAll('Yellow', 'Vàng')
    .replaceAll('Purple', 'Tím')
    .replace(/^(\d+) racers entered the market tent\. Betting opens soon\.$/, '$1 người chơi đã vào lều chợ. Cược sắp mở.')
    .replace(/^(.+) rolled (.+) ([123]) and earned 1 coin\.$/, '$1 tung xúc xắc $2 được $3 và nhận 1 xu.')
    .replace(/^(.+) camel moved ([123]) spaces?(?: carrying (.+))?\.$/, (_, camelName: string, steps: string, carriedNames?: string) =>
      carriedNames ? `Lạc đà ${camelName} đi ${steps} ô, kéo theo ${carriedNames.replace(' and ', ' và ')}.` : `Lạc đà ${camelName} đi ${steps} ô.`,
    )
    .replace(/^(.+) took a (.+) camel leg bet worth (\d+)\.$/, '$1 lấy vé cược chặng cho lạc đà $2 trị giá $3.')
    .replace(/^(.+) placed a final winner bet\.$/, '$1 đặt cược thắng chung cuộc.')
    .replace(/^(.+) placed a final loser bet\.$/, '$1 đặt cược về cuối chung cuộc.')
    .replace(/^Leg (\d+) is ready to score\.$/, 'Chặng $1 đã sẵn sàng tính điểm.')
    .replace(/^Leg (\d+) begins\. All dice are back in the pyramid\.$/, 'Chặng $1 bắt đầu. Tất cả xúc xắc đã trở lại tháp.')
    .replace(/^Leg (\d+) begins with fresh dice and betting tickets\.$/, 'Chặng $1 bắt đầu với xúc xắc và vé cược mới.')
    .replace(/^Leg (\d+) scored with no active leg bets\.$/, 'Chặng $1 được tính điểm nhưng không có cược chặng nào.')
    .replace(/^Final scoring: (.+) wins the race and (.+) finishes last\.$/, 'Tính điểm chung cuộc: $1 thắng cuộc đua và $2 về cuối.')
    .replace(/^(.+) wins the game\.$/, '$1 thắng ván chơi.')
    .replace(/^(.+)'s (.+) bet gained (\d+) coins?\.$/, 'Cược $2 của $1 nhận $3 xu.')
    .replace(/^(.+)'s (.+) bet lost (\d+) coin\.$/, 'Cược $2 của $1 mất $3 xu.')
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}
