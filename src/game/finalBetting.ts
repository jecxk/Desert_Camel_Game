import { addGameLog, advanceToNextPlayer, getCamelRanking } from './createInitialGame'
import { scoreLegBetsForCurrentState } from './betting'
import type {
  FinalBet,
  FinalBetResult,
  FinalBetType,
  GameState,
  RacingCamel,
  RacingCamelId,
} from '../types/game'

const FINAL_REWARDS = [8, 5, 3, 2]

export function placeFinalBet(
  gameState: GameState,
  playerId: string,
  camelId: RacingCamelId,
  type: FinalBetType,
): GameState {
  if (gameState.gamePhase !== 'playing') {
    return gameState
  }

  const player = gameState.players.find((candidate) => candidate.id === playerId)

  if (!player) {
    return gameState
  }

  const order =
    type === 'winner' ? gameState.finalWinnerBets.length : gameState.finalLoserBets.length
  const bet: FinalBet = {
    playerId,
    camelId,
    type,
    order,
  }
  const updatedState: GameState = {
    ...gameState,
    finalWinnerBets: type === 'winner' ? [...gameState.finalWinnerBets, bet] : gameState.finalWinnerBets,
    finalLoserBets: type === 'loser' ? [...gameState.finalLoserBets, bet] : gameState.finalLoserBets,
    players: gameState.players.map((candidate) => {
      if (candidate.id !== playerId) {
        return candidate
      }

      return type === 'winner'
        ? { ...candidate, finalWinnerBets: [...candidate.finalWinnerBets, bet] }
        : { ...candidate, finalLoserBets: [...candidate.finalLoserBets, bet] }
    }),
  }

  return advanceToNextPlayer(
    addGameLog(updatedState, `${player.name} đặt cược ${formatFinalBetType(type)} chung cuộc.`, 'bets'),
  )
}

export function scoreFinalBets(gameState: GameState): GameState {
  const legScoredState = hasActiveLegBets(gameState)
    ? scoreLegBetsForCurrentState({ ...gameState, gamePhase: 'leg-scoring' })
    : gameState
  const finalRanking = calculateFinalRanking(legScoredState)
  const winnerCamel = finalRanking[0]
  const loserCamel = finalRanking[finalRanking.length - 1]
  const winnerBetResults = scoreBetGroup(
    legScoredState,
    legScoredState.finalWinnerBets,
    winnerCamel.id,
  )
  const loserBetResults = scoreBetGroup(legScoredState, legScoredState.finalLoserBets, loserCamel.id)
  const allResults = [...winnerBetResults, ...loserBetResults]
  const coinChangeByPlayer = new Map<string, number>()

  allResults.forEach((result) => {
    coinChangeByPlayer.set(
      result.playerId,
      (coinChangeByPlayer.get(result.playerId) ?? 0) + result.coinChange,
    )
  })

  const scoredPlayers = legScoredState.players.map((player) => ({
    ...player,
    coins: player.coins + (coinChangeByPlayer.get(player.id) ?? 0),
  }))
  const playerRanking = [...scoredPlayers]
    .sort((left, right) => right.coins - left.coins)
    .map((player) => player.id)
  const winner = scoredPlayers.find((player) => player.id === playerRanking[0]) ?? null
  const scoredState: GameState = {
    ...legScoredState,
    players: scoredPlayers,
    gamePhase: 'game-over',
    finalScoringSummary: {
      finalRanking: finalRanking.map((camel) => camel.id),
      winnerCamelId: winnerCamel.id,
      loserCamelId: loserCamel.id,
      winnerBetResults,
      loserBetResults,
      playerRanking,
    },
    winner,
  }
  const withRevealLog = addGameLog(
    scoredState,
    `Tính điểm chung cuộc: ${winnerCamel.name} thắng cuộc đua và ${loserCamel.name} về cuối.`,
    'scoring',
  )

  return winner ? addGameLog(withRevealLog, `${winner.name} thắng ván chơi.`, 'scoring') : withRevealLog
}

export function getFinalWinner(gameState: GameState): RacingCamel {
  return calculateFinalRanking(gameState)[0]
}

export function getFinalLoser(gameState: GameState): RacingCamel {
  const ranking = calculateFinalRanking(gameState)
  return ranking[ranking.length - 1]
}

export function calculateFinalRanking(gameState: GameState): RacingCamel[] {
  return getCamelRanking(gameState)
}

function scoreBetGroup(
  gameState: GameState,
  bets: FinalBet[],
  correctCamelId: RacingCamelId,
): FinalBetResult[] {
  let correctBetIndex = 0

  return [...bets]
    .sort((left, right) => left.order - right.order)
    .map((bet) => {
      const player = gameState.players.find((candidate) => candidate.id === bet.playerId)
      const camel = gameState.camels.find((candidate) => candidate.id === bet.camelId)
      const isCorrect = bet.camelId === correctCamelId
      const coinChange = isCorrect ? getCorrectFinalReward(correctBetIndex++) : -1

      return {
        playerId: bet.playerId,
        playerName: player?.name ?? bet.playerId,
        camelId: bet.camelId,
        camelName: camel?.name ?? bet.camelId,
        type: bet.type,
        order: bet.order,
        isCorrect,
        coinChange,
      }
    })
}

function getCorrectFinalReward(correctBetIndex: number): number {
  return FINAL_REWARDS[correctBetIndex] ?? 1
}

function hasActiveLegBets(gameState: GameState): boolean {
  return gameState.players.some((player) => player.legBets.length > 0)
}

function formatFinalBetType(type: FinalBetType): string {
  return type === 'winner' ? 'thắng' : 'về cuối'
}
