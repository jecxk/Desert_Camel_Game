import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  chooseAIAction,
  evaluateFinalLoserOptions,
  evaluateFinalWinnerOptions,
  evaluateLegBetOptions,
  performAIAction,
} from './ai'
import {
  createInitialGameState,
  getCamelRanking,
  getLastCamel,
} from './createInitialGame'
import { scoreLegBets, takeLegBetTicket } from './betting'
import { rollDiceForCurrentPlayer } from './dice'
import {
  calculateFinalRanking,
  getFinalLoser,
  getFinalWinner,
  placeFinalBet,
  scoreFinalBets,
} from './finalBetting'
import { moveCamel } from './movement'
import { getSpectatorCount, getSpectatorEntries, type RoomPresenceEntry } from './multiplayer'
import type { BoardSpace, CamelId, GameState, RacingCamelId } from '../types/game'

const racingCamelIds: RacingCamelId[] = ['red', 'blue', 'green', 'yellow', 'purple']
const camelIds: CamelId[] = [...racingCamelIds, 'donkey-black', 'donkey-white']

afterEach(() => {
  vi.restoreAllMocks()
})

describe('initial game state', () => {
  it('creates players, camels, dice, and leg tickets', () => {
    const game = createInitialGameState(['Anna', 'Ben', 'Cleo'])

    expect(game.players).toHaveLength(3)
    expect(game.players.map((player) => player.coins)).toEqual([8, 8, 8])
    expect(game.camels).toHaveLength(7)
    expect(game.camels.filter((camel) => camel.kind === 'racer').every((camel) => camel.position === 0)).toBe(true)
    expect(game.camels.filter((camel) => camel.kind === 'donkey').every((camel) => camel.position === 16)).toBe(true)
    expect(game.camels.every((camel) => camel.stackId === null && camel.stackIndex === 0)).toBe(true)
    expect(stackIdsAt(game, 0)).toEqual(racingCamelIds)
    expect(stackIdsAt(game, 16)).toEqual(['donkey-black', 'donkey-white'])
    expect(game.availableDice).toEqual(camelIds)
    expect(game.legBetTickets).toHaveLength(25)

    for (const camelId of racingCamelIds) {
      expect(
        game.legBetTickets
          .filter((ticket) => ticket.camelId === camelId)
          .map((ticket) => ticket.value),
      ).toEqual([5, 3, 2, 2, 2])
    }
  })
})

describe('multiplayer room presence', () => {
  it('counts only explicit spectators, not players still picking a role', () => {
    const presence: RoomPresenceEntry[] = [
      { clientId: 'kh-player', playerId: 'player-1', spectatorName: null, lastSeenAt: 1 },
      { clientId: 'kh-picker', playerId: null, spectatorName: null, lastSeenAt: 2 },
      { clientId: 'kh-watch', playerId: null, spectatorName: 'Khán giả watch', lastSeenAt: 3 },
    ]

    expect(getSpectatorCount(presence)).toBe(1)
    expect(getSpectatorEntries(presence).map((entry) => entry.clientId)).toEqual(['kh-watch'])
  })
})

describe('camel ranking', () => {
  it('never includes donkeys in race ranking', () => {
    const game = createInitialGameState(['Anna', 'Ben'])

    expect(getCamelRanking(game).map((camel) => camel.id)).toEqual(racingCamelIds)
  })

  it('ranks a camel farther along the board higher', () => {
    const game = withBoardStacks(createInitialGameState(['Anna', 'Ben']), {
      0: ['green', 'yellow', 'purple'],
      2: ['red'],
      3: ['blue'],
    })

    expect(getCamelRanking(game)[0].id).toBe('blue')
  })

  it('ranks the higher camel in a stack ahead on the same space', () => {
    const game = withBoardStacks(createInitialGameState(['Anna', 'Ben']), {
      0: ['purple'],
      1: ['red', 'blue', 'yellow'],
      5: ['green'],
    })
    const ranking = getCamelRanking(game).map((camel) => camel.id)

    expect(ranking.indexOf('yellow')).toBeLessThan(ranking.indexOf('blue'))
    expect(ranking.indexOf('blue')).toBeLessThan(ranking.indexOf('red'))
  })

  it('detects the last camel', () => {
    const game = withBoardStacks(createInitialGameState(['Anna', 'Ben']), {
      0: ['purple'],
      1: ['red', 'blue', 'yellow'],
      5: ['green'],
    })

    expect(getLastCamel(game)?.id).toBe('purple')
  })
})

describe('camel movement and stacking', () => {
  it('moves one starting horse without carrying the other co-located horses', () => {
    const game = createInitialGameState(['Anna', 'Ben'])
    const moved = moveCamel(game, 'red', 2)

    expect(stackIdsAt(moved, 0)).toEqual(['blue', 'green', 'yellow', 'purple'])
    expect(stackIdsAt(moved, 2)).toEqual(['red'])
    expect(moved.camels.find((camel) => camel.id === 'red')).toMatchObject({
      stackId: null,
      stackIndex: 0,
    })
  })

  it('slides a camel one extra space when it stops on a dune-loop crest', () => {
    const game = withBoardStacks(
      { ...createInitialGameState(['Anna', 'Ben']), mapId: 'dune-loop' },
      { 0: ['red'], 9: ['blue', 'green', 'yellow', 'purple'] },
    )
    const moved = moveCamel(game, 'red', 2)

    expect(moved.camels.find((camel) => camel.id === 'red')?.position).toBe(2)

    const slid = moveCamel(moved, 'red', 2) // stops on crest space 4 → slides to 5
    expect(slid.camels.find((camel) => camel.id === 'red')?.position).toBe(5)
    expect(slid.gameLog.at(-1)?.text).toContain('đỉnh cồn cát')
  })

  it('does not apply the crest slide on other maps', () => {
    const game = withBoardStacks(createInitialGameState(['Anna', 'Ben']), {
      0: ['red'],
      9: ['blue', 'green', 'yellow', 'purple'],
    })
    const moved = moveCamel(moveCamel(game, 'red', 2), 'red', 2)

    expect(moved.camels.find((camel) => camel.id === 'red')?.position).toBe(4)
  })

  it('moves a single camel to an empty destination', () => {
    const game = withBoardStacks(createInitialGameState(['Anna', 'Ben']), {
      0: ['red'],
      5: ['blue', 'green', 'yellow', 'purple'],
    })
    const moved = moveCamel(game, 'red', 2)

    expect(stackIdsAt(moved, 0)).toEqual([])
    expect(stackIdsAt(moved, 2)).toEqual(['red'])
    expect(moved.camels.find((camel) => camel.id === 'red')?.position).toBe(2)
  })

  it('creates a real stack only after landing on an occupied position', () => {
    const game = moveCamel(createInitialGameState(['Anna', 'Ben']), 'red', 2)
    const moved = moveCamel(game, 'blue', 2)
    const red = moved.camels.find((camel) => camel.id === 'red')
    const blue = moved.camels.find((camel) => camel.id === 'blue')

    expect(stackIdsAt(moved, 2)).toEqual(['red', 'blue'])
    expect(red?.stackId).not.toBeNull()
    expect(blue?.stackId).toBe(red?.stackId)
    expect(red?.stackIndex).toBe(0)
    expect(blue?.stackIndex).toBe(1)
  })

  it('carries camels above, leaves camels below, and lands on top preserving order', () => {
    const game = withBoardStacks(createInitialGameState(['Anna', 'Ben']), {
      0: ['purple'],
      4: ['red', 'blue', 'yellow'],
      6: ['green'],
    })
    const moved = moveCamel(game, 'blue', 2)

    expect(stackIdsAt(moved, 4)).toEqual(['red'])
    expect(stackIdsAt(moved, 6)).toEqual(['green', 'blue', 'yellow'])
    expect(moved.camels.find((camel) => camel.id === 'blue')?.stackIndex).toBe(1)
    expect(moved.camels.find((camel) => camel.id === 'yellow')?.stackIndex).toBe(2)
  })

  it('moves donkeys backward and clamps them at the start', () => {
    const game = createInitialGameState(['Anna', 'Ben'])
    const moved = moveCamel(game, 'donkey-black', 3)
    const nearStart = withBoardStacks(createInitialGameState(['Anna', 'Ben']), {
      0: ['red', 'blue', 'green', 'yellow', 'purple', 'donkey-white'],
      1: ['donkey-black'],
    })
    const clamped = moveCamel(nearStart, 'donkey-black', 3)

    expect(moved.camels.find((camel) => camel.id === 'donkey-black')?.position).toBe(13)
    expect(clamped.camels.find((camel) => camel.id === 'donkey-black')?.position).toBe(0)
  })

  it('lets a donkey carry stacked horses away from the finish', () => {
    const game = withBoardStacks(createInitialGameState(['Anna', 'Ben']), {
      0: ['blue', 'green', 'yellow', 'purple', 'donkey-white'],
      10: ['donkey-black', 'red'],
    })
    const moved = moveCamel(game, 'donkey-black', 2)

    expect(stackIdsAt(moved, 10)).toEqual([])
    expect(stackIdsAt(moved, 8)).toEqual(['donkey-black', 'red'])
    expect(moved.camels.find((camel) => camel.id === 'red')?.position).toBe(8)
  })

  it('carries a whole stack when the bottom camel is a donkey', () => {
    const game = withBoardStacks(createInitialGameState(['Anna', 'Ben']), {
      0: ['red', 'blue', 'green'],
      10: ['donkey-black', 'yellow', 'purple'],
    })
    const moved = moveCamel(game, 'donkey-black', 3)

    expect(stackIdsAt(moved, 10)).toEqual([])
    expect(stackIdsAt(moved, 7)).toEqual(['donkey-black', 'yellow', 'purple'])
    const stackIds = new Set(
      moved.camels
        .filter((camel) => ['donkey-black', 'yellow', 'purple'].includes(camel.id))
        .map((camel) => camel.stackId),
    )
    expect(stackIds.size).toBe(1)
    expect([...stackIds][0]).not.toBeNull()
  })
})

describe('dice rolling', () => {
  it('removes one die, marks the camel moved, rewards the player, and advances turn', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const game = createInitialGameState(['Anna', 'Ben'])
    const result = rollDiceForCurrentPlayer(game)

    expect(result.diceRoll).toEqual({ camelId: 'red', value: 1 })
    expect(result.gameState.availableDice).toEqual([
      'blue',
      'green',
      'yellow',
      'purple',
      'donkey-black',
      'donkey-white',
    ])
    expect(result.gameState.camels.find((camel) => camel.id === 'red')?.hasMovedThisLeg).toBe(true)
    expect(result.gameState.players[0].coins).toBe(9)
    expect(result.gameState.currentPlayerIndex).toBe(1)
  })

  it('rolls a donkey die backward without ending the race', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.99)
    const game = createInitialGameState(['Anna', 'Ben'])
    const result = rollDiceForCurrentPlayer(game)

    expect(result.diceRoll).toEqual({ camelId: 'donkey-white', value: 3 })
    expect(result.gameState.camels.find((camel) => camel.id === 'donkey-white')?.position).toBe(13)
    expect(result.gameState.gamePhase).toBe('playing')
    expect(getCamelRanking(result.gameState).map((camel) => camel.id)).toEqual(racingCamelIds)
  })

  it('automatically scores the leg after all seven dice are rolled', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    let game = createInitialGameState(['Anna', 'Ben'])

    for (let roll = 0; roll < 7; roll += 1) {
      game = rollDiceForCurrentPlayer(game).gameState
    }

    expect(game.availableDice).toHaveLength(7)
    expect(game.rolledDiceThisLeg).toHaveLength(0)
    expect(game.gamePhase).toBe('playing')
    expect(game.currentLeg).toBe(2)
    expect(game.lastLegScoringSummary).toMatchObject({
      leg: 1,
      results: [],
    })
  })
})

describe('leg betting', () => {
  it('assigns the highest available ticket to the selected player', () => {
    const game = createInitialGameState(['Anna', 'Ben'])
    const next = takeLegBetTicket(game, 'player-1', 'red')

    expect(next.players[0].legBets).toHaveLength(1)
    expect(next.players[0].legBets[0]).toMatchObject({
      camelId: 'red',
      value: 5,
      takenByPlayerId: 'player-1',
    })
    expect(
      next.legBetTickets
        .filter((ticket) => ticket.camelId === 'red' && ticket.takenByPlayerId === null)
        .map((ticket) => ticket.value),
    ).toEqual([3, 2, 2, 2])
    expect(next.currentPlayerIndex).toBe(1)
  })

  it('scores first, second, and losing leg bets and clears them', () => {
    let game = createInitialGameState(['Anna', 'Ben', 'Cleo'])
    game = takeLegBetTicket(game, 'player-1', 'red')
    game = takeLegBetTicket(game, 'player-2', 'blue')
    game = takeLegBetTicket(game, 'player-3', 'green')
    game = withBoardStacks(game, {
      0: ['yellow', 'purple'],
      3: ['green'],
      4: ['blue'],
      5: ['red'],
    })
    game = { ...game, gamePhase: 'leg-scoring' }

    const scored = scoreLegBets(game)

    expect(scored.players.map((player) => player.coins)).toEqual([13, 9, 7])
    expect(scored.players.every((player) => player.legBets.length === 0)).toBe(true)
    expect(scored.currentLeg).toBe(2)
    expect(scored.gamePhase).toBe('playing')
    expect(scored.legBetTickets.filter((ticket) => ticket.takenByPlayerId === null)).toHaveLength(25)
  })
})

describe('final betting', () => {
  it('stores final bets with player, camel, type, and order', () => {
    let game = createInitialGameState(['Anna', 'Ben'])
    game = placeFinalBet(game, 'player-1', 'red', 'winner')
    game = placeFinalBet(game, 'player-2', 'purple', 'winner')
    game = placeFinalBet(game, 'player-1', 'green', 'loser')

    expect(game.finalWinnerBets).toEqual([
      { playerId: 'player-1', camelId: 'red', type: 'winner', order: 0 },
      { playerId: 'player-2', camelId: 'purple', type: 'winner', order: 1 },
    ])
    expect(game.finalLoserBets).toEqual([
      { playerId: 'player-1', camelId: 'green', type: 'loser', order: 0 },
    ])
  })

  it('scores final winner and loser bets by correct bet order', () => {
    let game = createInitialGameState(['Anna', 'Ben', 'Cleo'])
    game = placeFinalBet(game, 'player-1', 'red', 'winner')
    game = placeFinalBet(game, 'player-2', 'red', 'winner')
    game = placeFinalBet(game, 'player-3', 'blue', 'winner')
    game = placeFinalBet(game, 'player-1', 'purple', 'loser')
    game = placeFinalBet(game, 'player-2', 'purple', 'loser')
    game = placeFinalBet(game, 'player-3', 'green', 'loser')
    game = withBoardStacks(game, {
      0: ['purple'],
      2: ['green'],
      3: ['yellow'],
      4: ['blue'],
      5: ['red'],
    })

    const scored = scoreFinalBets(game)

    expect(scored.finalScoringSummary?.winnerBetResults.map((result) => result.coinChange)).toEqual([
      8,
      5,
      -1,
    ])
    expect(scored.finalScoringSummary?.loserBetResults.map((result) => result.coinChange)).toEqual([
      8,
      5,
      -1,
    ])
    expect(scored.players.map((player) => player.coins)).toEqual([24, 18, 6])
    expect(scored.finalScoringSummary?.playerRanking).toEqual(['player-1', 'player-2', 'player-3'])
    expect(scored.winner?.id).toBe('player-1')
    expect(scored.gamePhase).toBe('game-over')
  })

  it('calculates final ranking, winner, and loser', () => {
    const game = withBoardStacks(createInitialGameState(['Anna', 'Ben']), {
      0: ['purple'],
      5: ['red', 'blue'],
      7: ['green', 'yellow'],
    })

    expect(calculateFinalRanking(game).map((camel) => camel.id)).toEqual([
      'yellow',
      'green',
      'blue',
      'red',
      'purple',
    ])
    expect(getFinalWinner(game).id).toBe('yellow')
    expect(getFinalLoser(game).id).toBe('purple')
  })

  it('scores final bets with mixed correct and incorrect bets by order', () => {
    let game = createInitialGameState(['Anna', 'Ben', 'Cleo', 'Dung'])
    game = placeFinalBet(game, 'player-1', 'red', 'winner')
    game = placeFinalBet(game, 'player-2', 'blue', 'winner')
    game = placeFinalBet(game, 'player-3', 'red', 'winner')
    game = placeFinalBet(game, 'player-4', 'green', 'winner')
    game = placeFinalBet(game, 'player-1', 'purple', 'loser')
    game = placeFinalBet(game, 'player-2', 'green', 'loser')
    game = placeFinalBet(game, 'player-3', 'purple', 'loser')
    game = placeFinalBet(game, 'player-4', 'blue', 'loser')
    game = withBoardStacks(game, {
      0: ['purple'],
      2: ['green'],
      3: ['yellow'],
      4: ['blue'],
      5: ['red'],
    })

    const scored = scoreFinalBets(game)
    const winnerResults = scored.finalScoringSummary?.winnerBetResults
    const loserResults = scored.finalScoringSummary?.loserBetResults

    // player-1 bet red first (correct) -> +8
    expect(winnerResults?.find((r) => r.playerId === 'player-1')?.coinChange).toBe(8)
    // player-2 bet blue (incorrect) -> -1
    expect(winnerResults?.find((r) => r.playerId === 'player-2')?.coinChange).toBe(-1)
    // player-3 bet red second (correct) -> +5
    expect(winnerResults?.find((r) => r.playerId === 'player-3')?.coinChange).toBe(5)
    // player-4 bet green (incorrect) -> -1
    expect(winnerResults?.find((r) => r.playerId === 'player-4')?.coinChange).toBe(-1)

    // player-1 bet purple first (correct) -> +8
    expect(loserResults?.find((r) => r.playerId === 'player-1')?.coinChange).toBe(8)
    // player-2 bet green (incorrect) -> -1
    expect(loserResults?.find((r) => r.playerId === 'player-2')?.coinChange).toBe(-1)
    // player-3 bet purple second (correct) -> +5
    expect(loserResults?.find((r) => r.playerId === 'player-3')?.coinChange).toBe(5)
    // player-4 bet blue (incorrect) -> -1
    expect(loserResults?.find((r) => r.playerId === 'player-4')?.coinChange).toBe(-1)

    // Anna: 8 + 8 = 16, Ben: -1 + -1 = -2, Cleo: 5 + 5 = 10, Dung: -1 + -1 = -2
    expect(scored.players.map((player) => player.coins)).toEqual([24, 6, 18, 6])
  })
})

describe('edge cases', () => {
  it('ends the race when a camel reaches the finish and scores active leg bets before final bets', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    let game = createInitialGameState(['Anna', 'Ben'], 2)
    game = takeLegBetTicket(game, 'player-1', 'red')
    game = placeFinalBet(game, 'player-2', 'red', 'winner')
    game = withBoardStacks(game, {
      0: ['blue', 'green', 'yellow', 'purple'],
      1: ['red'],
    })

    const result = rollDiceForCurrentPlayer(game).gameState

    expect(result.gamePhase).toBe('game-over')
    expect(result.lastLegScoringSummary?.results[0]).toMatchObject({
      playerId: 'player-1',
      camelId: 'red',
      coinChange: 5,
    })
    expect(result.finalScoringSummary?.winnerBetResults[0]).toMatchObject({
      playerId: 'player-2',
      camelId: 'red',
      coinChange: 8,
    })
    expect(result.players.map((player) => player.coins)).toEqual([14, 16])
  })

  it('blocks actions when the game is not playing', () => {
    const game = { ...createInitialGameState(['Anna', 'Ben']), gamePhase: 'leg-scoring' as const }

    expect(rollDiceForCurrentPlayer(game).gameState).toBe(game)
    expect(takeLegBetTicket(game, 'player-1', 'red')).toBe(game)
    expect(placeFinalBet(game, 'player-1', 'red', 'winner')).toBe(game)
    expect(moveCamel(game, 'red', 1)).toBe(game)
  })

  it('does not take a ticket when none remain for that camel', () => {
    let game = createInitialGameState(['Anna', 'Ben'])
    game = takeLegBetTicket(game, 'player-1', 'red')
    game = takeLegBetTicket(game, 'player-1', 'red')
    game = takeLegBetTicket(game, 'player-1', 'red')
    game = takeLegBetTicket(game, 'player-1', 'red')
    game = takeLegBetTicket(game, 'player-1', 'red')

    const afterSoldOutAttempt = takeLegBetTicket(game, 'player-1', 'red')

    expect(afterSoldOutAttempt).toBe(game)
    expect(game.players[0].legBets.filter((ticket) => ticket.camelId === 'red')).toHaveLength(5)
  })

  it('stacks all camels when a group lands on multiple independent camels', () => {
    const game = withBoardStacks(createInitialGameState(['Anna', 'Ben']), {
      0: ['yellow', 'purple'],
      3: ['donkey-black'],
    })
    // Move donkey-black from 3 back to 0, landing on the two independent camels
    const g1 = moveCamel(game, 'donkey-black', 3)

    expect(stackIdsAt(g1, 0)).toContain('yellow')
    expect(stackIdsAt(g1, 0)).toContain('purple')
    expect(stackIdsAt(g1, 0)).toContain('donkey-black')
    const stackIds = new Set(
      g1.camels
        .filter((camel) => ['yellow', 'purple', 'donkey-black'].includes(camel.id))
        .map((camel) => camel.stackId),
    )
    expect(stackIds.size).toBe(1)
    expect([...stackIds][0]).not.toBeNull()
  })

  it('triggers oasis trap and moves camel forward extra space', () => {
    let game = createInitialGameState(['Anna', 'Ben'])
    game = {
      ...game,
      board: game.board.map((space) =>
        space.index === 3 ? { ...space, trap: { ownerPlayerId: 'player-1', effect: 1 } } : space,
      ),
    }
    const moved = moveCamel(game, 'red', 3)

    expect(moved.camels.find((camel) => camel.id === 'red')?.position).toBe(4)
    expect(moved.players[0].coins).toBe(9)
  })

  it('triggers mirage trap and moves camel backward one space', () => {
    let game = createInitialGameState(['Anna', 'Ben'])
    game = {
      ...game,
      board: game.board.map((space) =>
        space.index === 3 ? { ...space, trap: { ownerPlayerId: 'player-1', effect: -1 } } : space,
      ),
    }
    const moved = moveCamel(game, 'red', 3)

    expect(moved.camels.find((camel) => camel.id === 'red')?.position).toBe(2)
    expect(moved.players[0].coins).toBe(9)
  })
})

describe('AI decisions', () => {
  it('evaluates high-value leading leg bet options first', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const game = withBoardStacks(createInitialGameState([{ name: 'Bot Omar', isAI: true }, 'Anna']), {
      0: ['blue', 'green', 'yellow', 'purple'],
      5: ['red'],
    })

    expect(evaluateLegBetOptions(game)[0]).toMatchObject({
      camelId: 'red',
      ticketValue: 5,
    })
  })

  it('evaluates final winner and loser options from race position', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const game = withBoardStacks(createInitialGameState([{ name: 'Bot Omar', isAI: true }, 'Anna']), {
      0: ['purple'],
      2: ['green'],
      5: ['red'],
      8: ['blue'],
      10: ['yellow'],
    })

    expect(evaluateFinalWinnerOptions(game)[0].camelId).toBe('yellow')
    expect(evaluateFinalLoserOptions(game)[0].camelId).toBe('purple')
  })

  it('chooses and performs an AI leg bet when the leading ticket is attractive', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const game = withBoardStacks(createInitialGameState([{ name: 'Bot Omar', isAI: true }, 'Anna']), {
      0: ['blue', 'green', 'yellow', 'purple'],
      5: ['red'],
    })
    const action = chooseAIAction(game, game.players[0])
    const next = performAIAction(game)

    expect(action).toEqual({ type: 'leg-bet', camelId: 'red' })
    expect(next.players[0].legBets[0]).toMatchObject({ camelId: 'red', value: 5 })
    expect(next.currentPlayerIndex).toBe(1)
  })

  it('does nothing for a human player or non-playing phase', () => {
    const humanGame = createInitialGameState(['Anna', { name: 'Bot Omar', isAI: true }])
    const scoringGame = { ...createInitialGameState([{ name: 'Bot Omar', isAI: true }, 'Anna']), gamePhase: 'leg-scoring' as const }

    expect(performAIAction(humanGame)).toBe(humanGame)
    expect(performAIAction(scoringGame)).toBe(scoringGame)
  })
})

function withBoardStacks(gameState: GameState, stacks: Record<number, CamelId[]>): GameState {
  const board: BoardSpace[] = gameState.board.map((space) => ({
    ...space,
    camels: stacks[space.index] ? [...stacks[space.index]] : [],
  }))
  const positionByCamel = new Map<
    CamelId,
    { position: number; stackId: string | null; stackIndex: number }
  >()

  board.forEach((space) => {
    space.camels.forEach((camelId, stackIndex) => {
      positionByCamel.set(camelId, {
        position: space.index,
        stackId: space.camels.length > 1 ? `test-stack-${space.index}` : null,
        stackIndex: space.camels.length > 1 ? stackIndex : 0,
      })
    })
  })

  return {
    ...gameState,
    board,
    camels: gameState.camels.map((camel) => ({
      ...camel,
      ...(positionByCamel.get(camel.id) ?? {}),
    })),
  }
}

function stackIdsAt(gameState: GameState, position: number): CamelId[] {
  return gameState.board.find((space) => space.index === position)?.camels ?? []
}
