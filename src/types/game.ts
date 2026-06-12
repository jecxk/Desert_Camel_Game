export type PlayerId = string
export type RacingCamelId = 'red' | 'blue' | 'green' | 'yellow' | 'purple'
export type DonkeyId = 'donkey-black' | 'donkey-white'
export type CamelId = RacingCamelId | DonkeyId
export type CamelKind = 'racer' | 'donkey'

export type AppView = 'setup' | 'game'
export type MapId = 'oasis-circle' | 'canyon-run' | 'dune-loop'
export type GamePhase = 'setup' | 'playing' | 'leg-scoring' | 'final-scoring' | 'game-over'
export type FinalBetType = 'winner' | 'loser'
export type GameLogCategory = 'movement' | 'bets' | 'scoring' | 'system'

export interface DiceRoll {
  camelId: CamelId
  value: number
}

export interface LegBetTicket {
  id: string
  camelId: RacingCamelId
  value: number
  takenByPlayerId: PlayerId | null
  takenOrder: number | null
}

export interface FinalBet {
  playerId: PlayerId
  camelId: RacingCamelId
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
  kind: CamelKind
  name: string
  color: string
  colorClass: string
  position: number
  stackId: string | null
  stackIndex: number
  hasMovedThisLeg: boolean
}

export type RacingCamel = Camel & { id: RacingCamelId; kind: 'racer' }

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
  camelId: RacingCamelId
  camelName: string
  ticketValue: number
  rankingPosition: number
  coinChange: number
}

export interface LegScoringSummary {
  leg: number
  ranking: RacingCamelId[]
  results: LegBetResult[]
}

export interface FinalBetResult {
  playerId: PlayerId
  playerName: string
  camelId: RacingCamelId
  camelName: string
  type: FinalBetType
  order: number
  isCorrect: boolean
  coinChange: number
}

export interface FinalScoringSummary {
  finalRanking: RacingCamelId[]
  winnerCamelId: RacingCamelId
  loserCamelId: RacingCamelId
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
  mapId: MapId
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
