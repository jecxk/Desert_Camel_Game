export type PlayerId = string
export type CamelId = 'red' | 'blue' | 'green' | 'yellow' | 'purple'

export type AppView = 'setup' | 'game'
export type GamePhase = 'setup' | 'playing' | 'leg-scoring' | 'final-scoring' | 'game-over'
export type FinalBetType = 'winner' | 'loser'
export type GameLogCategory = 'movement' | 'bets' | 'scoring' | 'system'

export interface DiceRoll {
  camelId: CamelId
  value: number
}

export interface LegBetTicket {
  id: string
  camelId: CamelId
  value: number
  takenByPlayerId: PlayerId | null
  takenOrder: number | null
}

export interface FinalBet {
  playerId: PlayerId
  camelId: CamelId
  type: FinalBetType
  order: number
}

export interface Player {
  id: PlayerId
  name: string
  isAI: boolean
  coins: number
  legBets: LegBetTicket[]
  finalWinnerBets: FinalBet[]
  finalLoserBets: FinalBet[]
}

export interface PlayerSetup {
  name: string
  isAI: boolean
}

export interface Camel {
  id: CamelId
  name: string
  color: string
  colorClass: string
  position: number
  stackId: string | null
  stackIndex: number
  hasMovedThisLeg: boolean
}

export interface BoardTrap {
  ownerPlayerId: PlayerId
  effect: 1 | -1
}

export interface BoardSpace {
  index: number
  camels: CamelId[]
  trap: BoardTrap | null
}

export interface GameLogEntry {
  id: string
  turn: number
  category: GameLogCategory
  timestamp: number
  text: string
}

export interface LegBetResult {
  playerId: PlayerId
  playerName: string
  camelId: CamelId
  camelName: string
  ticketValue: number
  rankingPosition: number
  coinChange: number
}

export interface LegScoringSummary {
  leg: number
  ranking: CamelId[]
  results: LegBetResult[]
}

export interface FinalBetResult {
  playerId: PlayerId
  playerName: string
  camelId: CamelId
  camelName: string
  type: FinalBetType
  order: number
  isCorrect: boolean
  coinChange: number
}

export interface FinalScoringSummary {
  finalRanking: CamelId[]
  winnerCamelId: CamelId
  loserCamelId: CamelId
  winnerBetResults: FinalBetResult[]
  loserBetResults: FinalBetResult[]
  playerRanking: PlayerId[]
}

export interface GameState {
  players: Player[]
  camels: Camel[]
  board: BoardSpace[]
  currentPlayerIndex: number
  currentLeg: number
  finishLine: number
  availableDice: CamelId[]
  rolledDiceThisLeg: DiceRoll[]
  legBetTickets: LegBetTicket[]
  finalWinnerBets: FinalBet[]
  finalLoserBets: FinalBet[]
  gamePhase: GamePhase
  gameLog: GameLogEntry[]
  lastLegScoringSummary: LegScoringSummary | null
  finalScoringSummary: FinalScoringSummary | null
  winner: Player | null
}
