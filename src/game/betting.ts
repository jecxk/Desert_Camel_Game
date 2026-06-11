import {
  addGameLog,
  advanceToNextPlayer,
  createInitialLegBetTickets,
  getCamelRanking,
} from './createInitialGame'
import type { GameState, LegBetResult, LegBetTicket, RacingCamelId } from '../types/game'

export function initializeLegBetTickets(): LegBetTicket[] {
  return createInitialLegBetTickets()
}

export function takeLegBetTicket(
  gameState: GameState,
  playerId: string,
  camelId: RacingCamelId,
): GameState {
  if (gameState.gamePhase !== 'playing') {
    return gameState
  }

  const player = gameState.players.find((candidate) => candidate.id === playerId)
  const ticket = getHighestAvailableTicket(gameState, camelId)

  if (!player || !ticket) {
    return gameState
  }

  const takenOrder = gameState.legBetTickets.filter((candidate) => candidate.takenByPlayerId).length
  const takenTicket = {
    ...ticket,
    takenByPlayerId: playerId,
    takenOrder,
  }
  const camelName = gameState.camels.find((camel) => camel.id === camelId)?.name ?? camelId
  const updatedState: GameState = {
    ...gameState,
    legBetTickets: gameState.legBetTickets.map((candidate) =>
      candidate.id === ticket.id ? takenTicket : candidate,
    ),
    players: gameState.players.map((candidate) =>
      candidate.id === playerId
        ? { ...candidate, legBets: [...candidate.legBets, takenTicket] }
        : candidate,
    ),
  }

  return advanceToNextPlayer(
    addGameLog(
      updatedState,
      `${player.name} lấy vé cược chặng cho lạc đà ${camelName} trị giá ${ticket.value}.`,
      'bets',
    ),
  )
}

export function scoreLegBets(gameState: GameState): GameState {
  if (gameState.gamePhase !== 'leg-scoring') {
    return gameState
  }

  return resetLegForNextRound(scoreLegBetsForCurrentState(gameState))
}

export function scoreLegBetsForCurrentState(gameState: GameState): GameState {
  const ranking = getCamelRanking(gameState)
  const rankingByCamel = new Map(ranking.map((camel, index) => [camel.id, index + 1]))
  const results = gameState.players.flatMap((player) =>
    player.legBets.map<LegBetResult>((ticket) => {
      const camel = gameState.camels.find((candidate) => candidate.id === ticket.camelId)
      const rankingPosition = rankingByCamel.get(ticket.camelId) ?? ranking.length

      return {
        playerId: player.id,
        playerName: player.name,
        camelId: ticket.camelId,
        camelName: camel?.name ?? ticket.camelId,
        ticketValue: ticket.value,
        rankingPosition,
        coinChange: getLegBetCoinChange(ticket.value, rankingPosition),
      }
    }),
  )
  const resultsByPlayer = new Map<string, number>()

  results.forEach((result) => {
    resultsByPlayer.set(result.playerId, (resultsByPlayer.get(result.playerId) ?? 0) + result.coinChange)
  })

  const scoredState: GameState = {
    ...gameState,
    players: gameState.players.map((player) => ({
      ...player,
      coins: player.coins + (resultsByPlayer.get(player.id) ?? 0),
      legBets: [],
    })),
    lastLegScoringSummary: {
      leg: gameState.currentLeg,
      ranking: ranking.map((camel) => camel.id),
      results,
    },
  }
  const loggedState =
    results.length === 0
      ? addGameLog(scoredState, `Chặng ${gameState.currentLeg} được tính điểm nhưng không có cược chặng nào.`, 'scoring')
      : results.reduce(
          (state, result) =>
            addGameLog(
              state,
              `Cược ${result.camelName} của ${result.playerName} ${formatCoinChange(result.coinChange)}.`,
              'scoring',
            ),
          scoredState,
        )

  return loggedState
}

export function resetLegForNextRound(gameState: GameState): GameState {
  const allDice = gameState.camels.map((camel) => camel.id)

  return addGameLog(
    {
      ...gameState,
      currentLeg: gameState.currentLeg + 1,
      availableDice: allDice,
      rolledDiceThisLeg: [],
      legBetTickets: initializeLegBetTickets(),
      gamePhase: 'playing',
      board: gameState.board.map((space) => (space.trap ? { ...space, trap: null } : space)),
      camels: gameState.camels.map((camel) => ({
        ...camel,
        hasMovedThisLeg: false,
      })),
    },
    `Chặng ${gameState.currentLeg + 1} bắt đầu với xúc xắc và vé cược mới.`,
    'system',
  )
}

function getHighestAvailableTicket(gameState: GameState, camelId: RacingCamelId): LegBetTicket | null {
  return (
    gameState.legBetTickets
      .filter((ticket) => ticket.camelId === camelId && ticket.takenByPlayerId === null)
      .sort((left, right) => right.value - left.value)[0] ?? null
  )
}

function getLegBetCoinChange(ticketValue: number, rankingPosition: number): number {
  if (rankingPosition === 1) {
    return ticketValue
  }

  if (rankingPosition === 2) {
    return 1
  }

  return -1
}

function formatCoinChange(value: number): string {
  return value >= 0 ? `nhận ${value} xu` : `mất ${Math.abs(value)} xu`
}
