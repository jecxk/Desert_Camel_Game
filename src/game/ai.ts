import { takeLegBetTicket } from './betting'
import { getCamelRanking, isRacingCamel } from './createInitialGame'
import { rollDiceForCurrentPlayer } from './dice'
import { placeFinalBet } from './finalBetting'
import type { GameState, Player, RacingCamelId } from '../types/game'

export type AIAction =
  | { type: 'roll' }
  | { type: 'leg-bet'; camelId: RacingCamelId }
  | { type: 'final-winner'; camelId: RacingCamelId }
  | { type: 'final-loser'; camelId: RacingCamelId }

export interface AIOption {
  camelId: RacingCamelId
  score: number
  ticketValue?: number
}

export function chooseAIAction(gameState: GameState, aiPlayer: Player): AIAction {
  if (!aiPlayer.isAI || gameState.gamePhase !== 'playing') {
    return { type: 'roll' }
  }

  const legOptions = evaluateLegBetOptions(gameState)
  const winnerOptions = evaluateFinalWinnerOptions(gameState)
  const loserOptions = evaluateFinalLoserOptions(gameState)
  const rolledDiceCount = gameState.rolledDiceThisLeg.length
  const randomness = Math.random()
  const topLegOption = legOptions[0]
  const topWinnerOption = winnerOptions[0]
  const topLoserOption = loserOptions[0]

  if (topLegOption) {
    const betChance =
      rolledDiceCount === 0
        ? 0.35
        : Math.min(0.8, 0.25 + rolledDiceCount * 0.12 + topLegOption.score * 0.04)

    if (randomness < betChance) {
      return { type: 'leg-bet', camelId: topLegOption.camelId }
    }
  }

  if (topWinnerOption && topWinnerOption.score >= 8 && randomness < 0.2) {
    return { type: 'final-winner', camelId: topWinnerOption.camelId }
  }

  if (topLoserOption && topLoserOption.score >= 8 && randomness >= 0.2 && randomness < 0.35) {
    return { type: 'final-loser', camelId: topLoserOption.camelId }
  }

  return { type: 'roll' }
}

export function evaluateLegBetOptions(gameState: GameState): AIOption[] {
  const ranking = getCamelRanking(gameState)
  const rankingByCamel = new Map(ranking.map((camel, index) => [camel.id, index + 1]))
  const leader = ranking[0]

  return gameState.camels
    .filter(isRacingCamel)
    .map((camel): AIOption | null => {
      const ticket = gameState.legBetTickets
        .filter((candidate) => candidate.camelId === camel.id && candidate.takenByPlayerId === null)
        .sort((left, right) => right.value - left.value)[0]

      if (!ticket) {
        return null
      }

      const rank = rankingByCamel.get(camel.id) ?? ranking.length
      const distanceBehindLeader = leader.position - camel.position
      const rankScore = Math.max(0, 6 - rank * 1.5)
      const positionScore = Math.max(0, 4 - distanceBehindLeader)
      const highTicketScore = ticket.value

      return {
        camelId: camel.id,
        ticketValue: ticket.value,
        score: highTicketScore + rankScore + positionScore + Math.random(),
      }
    })
    .filter((option): option is AIOption => option !== null)
    .sort((left, right) => right.score - left.score)
}

export function evaluateFinalWinnerOptions(gameState: GameState): AIOption[] {
  const ranking = getCamelRanking(gameState)
  const leader = ranking[0]

  return ranking
    .map((camel, index) => ({
      camelId: camel.id,
      score:
        10 -
        index * 2 +
        Math.max(0, camel.position - ranking[ranking.length - 1].position) +
        (camel.id === leader.id ? 2 : 0) +
        Math.random(),
    }))
    .sort((left, right) => right.score - left.score)
}

export function evaluateFinalLoserOptions(gameState: GameState): AIOption[] {
  const ranking = getCamelRanking(gameState)
  const leader = ranking[0]

  return [...ranking]
    .reverse()
    .map((camel, index) => ({
      camelId: camel.id,
      score:
        10 -
        index * 2 +
        Math.max(0, leader.position - camel.position) +
        (camel.stackIndex === 0 ? 1 : 0) +
        Math.random(),
    }))
    .sort((left, right) => right.score - left.score)
}

export function performAIAction(gameState: GameState): GameState {
  const aiPlayer = gameState.players[gameState.currentPlayerIndex]

  if (!aiPlayer?.isAI || gameState.gamePhase !== 'playing') {
    return gameState
  }

  const action = chooseAIAction(gameState, aiPlayer)

  switch (action.type) {
    case 'leg-bet':
      return takeLegBetTicket(gameState, aiPlayer.id, action.camelId)
    case 'final-winner':
      return placeFinalBet(gameState, aiPlayer.id, action.camelId, 'winner')
    case 'final-loser':
      return placeFinalBet(gameState, aiPlayer.id, action.camelId, 'loser')
    case 'roll':
      return rollDiceForCurrentPlayer(gameState).gameState
  }
}
