import { addGameLog } from './createInitialGame'
import type { Camel, CamelId, GameState } from '../types/game'

export interface CamelGroup {
  camelIds: CamelId[]
  sourcePosition: number
}

export interface CamelGroupRemoval {
  gameState: GameState
  camelGroup: CamelGroup
}

export function getStackAtPosition(gameState: GameState, position: number): Camel[] {
  const camelById = new Map(gameState.camels.map((camel) => [camel.id, camel]))
  const space = gameState.board.find((boardSpace) => boardSpace.index === position)

  return (
    space?.camels
      .map((camelId) => camelById.get(camelId))
      .filter((camel): camel is Camel => Boolean(camel)) ?? []
  )
}

export function removeCamelGroupFromStack(
  gameState: GameState,
  camelId: CamelId,
): CamelGroupRemoval {
  const sourceSpace = gameState.board.find((space) => space.camels.includes(camelId))

  if (!sourceSpace) {
    return {
      gameState,
      camelGroup: { camelIds: [], sourcePosition: 0 },
    }
  }

  const stackIndex = sourceSpace.camels.indexOf(camelId)
  const camelIds = sourceSpace.camels.slice(stackIndex)
  const remainingCamelIds = sourceSpace.camels.slice(0, stackIndex)

  const board = gameState.board.map((space) =>
    space.index === sourceSpace.index ? { ...space, camels: remainingCamelIds } : space,
  )

  return {
    gameState: syncCamelsToBoard({ ...gameState, board }),
    camelGroup: {
      camelIds,
      sourcePosition: sourceSpace.index,
    },
  }
}

export function placeCamelGroupOnDestination(
  gameState: GameState,
  camelGroup: CamelGroup,
  destinationPosition: number,
): GameState {
  const safeDestination = Math.min(destinationPosition, gameState.finishLine)

  const board = gameState.board.map((space) =>
    space.index === safeDestination
      ? { ...space, camels: [...space.camels, ...camelGroup.camelIds] }
      : space,
  )

  return syncCamelsToBoard({ ...gameState, board })
}

export function hasAnyCamelFinished(gameState: GameState): boolean {
  return gameState.camels.some((camel) => camel.position >= gameState.finishLine)
}

export function moveCamel(gameState: GameState, camelId: CamelId, steps: 1 | 2 | 3): GameState {
  const movingCamel = gameState.camels.find((camel) => camel.id === camelId)

  if (!movingCamel || gameState.gamePhase !== 'playing') {
    return gameState
  }

  const { gameState: withoutMovingGroup, camelGroup } = removeCamelGroupFromStack(
    gameState,
    camelId,
  )

  if (camelGroup.camelIds.length === 0) {
    return gameState
  }

  const destinationPosition = camelGroup.sourcePosition + steps
  const placedState = placeCamelGroupOnDestination(
    withoutMovingGroup,
    camelGroup,
    destinationPosition,
  )
  const movedState = {
    ...placedState,
    camels: placedState.camels.map((camel) =>
      camel.id === camelId ? { ...camel, hasMovedThisLeg: true } : camel,
    ),
    availableDice: placedState.availableDice.filter((availableCamelId) => availableCamelId !== camelId),
    rolledDiceThisLeg: [...placedState.rolledDiceThisLeg, { camelId, value: steps }],
  }
  const carriedCamelNames = camelGroup.camelIds
    .filter((carriedCamelId) => carriedCamelId !== camelId)
    .map((carriedCamelId) => getCamelName(gameState, carriedCamelId))

  const carryingText =
    carriedCamelNames.length > 0 ? `, kéo theo ${formatCamelList(carriedCamelNames)}` : ''
  const loggedState = addGameLog(
    movedState,
    `Lạc đà ${movingCamel.name} đi ${steps} ô${carryingText}.`,
    'movement',
  )

  return hasAnyCamelFinished(loggedState)
    ? {
        ...loggedState,
        gamePhase: 'final-scoring',
      }
    : loggedState
}

function syncCamelsToBoard(gameState: GameState): GameState {
  const camelPositions = new Map<CamelId, { position: number; stackIndex: number }>()

  gameState.board.forEach((space) => {
    space.camels.forEach((camelId, stackIndex) => {
      camelPositions.set(camelId, { position: space.index, stackIndex })
    })
  })

  return {
    ...gameState,
    camels: gameState.camels.map((camel) => ({
      ...camel,
      ...(camelPositions.get(camel.id) ?? {}),
    })),
  }
}

function getCamelName(gameState: GameState, camelId: CamelId): string {
  return gameState.camels.find((camel) => camel.id === camelId)?.name ?? camelId
}

function formatCamelList(camelNames: string[]): string {
  if (camelNames.length <= 1) {
    return camelNames[0] ?? ''
  }

  return `${camelNames.slice(0, -1).join(', ')} và ${camelNames[camelNames.length - 1]}`
}
