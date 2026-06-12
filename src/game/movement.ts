import { addGameLog } from './createInitialGame'
import { isCrestSpace } from './maps'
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
  const movingCamel = gameState.camels.find((camel) => camel.id === camelId)

  if (!sourceSpace || !movingCamel) {
    return {
      gameState,
      camelGroup: { camelIds: [], sourcePosition: 0 },
    }
  }

  const camelIds =
    movingCamel.stackId === null
      ? [camelId]
      : gameState.camels
          .filter(
            (camel) =>
              camel.position === sourceSpace.index &&
              camel.stackId === movingCamel.stackId &&
              camel.stackIndex >= movingCamel.stackIndex,
          )
          .sort((left, right) => left.stackIndex - right.stackIndex)
          .map((camel) => camel.id)
  const movingCamelIds = new Set(camelIds)
  const remainingCamelIds = sourceSpace.camels.filter((candidateId) => !movingCamelIds.has(candidateId))

  const board = gameState.board.map((space) =>
    space.index === sourceSpace.index ? { ...space, camels: remainingCamelIds } : space,
  )
  const camels = normalizeStack(
    gameState.camels.map((camel) =>
      movingCamelIds.has(camel.id)
        ? { ...camel, stackId: null, stackIndex: 0 }
        : camel,
    ),
    movingCamel.stackId,
    remainingCamelIds,
  )

  return {
    gameState: syncCamelPositionsToBoard({ ...gameState, board, camels }),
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
  const safeDestination = Math.max(0, Math.min(destinationPosition, gameState.finishLine))
  const destinationSpace = gameState.board.find((space) => space.index === safeDestination)
  const destinationCamelIds = destinationSpace?.camels ?? []
  const camelById = new Map(gameState.camels.map((camel) => [camel.id, camel]))
  const targetCamel = [...destinationCamelIds]
    .map((camelId, boardOrder) => ({ camel: camelById.get(camelId), boardOrder }))
    .filter((entry): entry is { camel: Camel; boardOrder: number } => Boolean(entry.camel))
    .sort(
      (left, right) =>
        right.camel.stackIndex - left.camel.stackIndex || right.boardOrder - left.boardOrder,
    )[0]?.camel
  const destinationStackId = targetCamel?.stackId ?? (targetCamel ? createStackId(targetCamel.id, camelGroup.camelIds[0]) : null)
  const destinationStackCamelIds =
    targetCamel && destinationStackId
      ? targetCamel.stackId
        ? gameState.camels
            .filter(
              (camel) =>
                camel.position === safeDestination && camel.stackId === targetCamel.stackId,
            )
            .sort((left, right) => left.stackIndex - right.stackIndex)
            .map((camel) => camel.id)
        : destinationCamelIds
      : []
  const movingStackId =
    destinationStackId ?? (camelGroup.camelIds.length > 1 ? createStackId(camelGroup.camelIds[0], 'moving') : null)
  const stackIndexByCamel = new Map<CamelId, number>()

  destinationStackCamelIds.forEach((camelId, stackIndex) => {
    stackIndexByCamel.set(camelId, stackIndex)
  })
  camelGroup.camelIds.forEach((camelId, index) => {
    stackIndexByCamel.set(camelId, destinationStackCamelIds.length + index)
  })

  const board = gameState.board.map((space) =>
    space.index === safeDestination
      ? { ...space, camels: [...space.camels, ...camelGroup.camelIds] }
      : space,
  )
  const affectedCamelIds = new Set([...destinationStackCamelIds, ...camelGroup.camelIds])
  const camels = gameState.camels.map((camel) =>
    affectedCamelIds.has(camel.id)
      ? {
          ...camel,
          stackId: movingStackId,
          stackIndex: stackIndexByCamel.get(camel.id) ?? 0,
        }
      : camel,
  )

  return syncCamelPositionsToBoard({ ...gameState, board, camels })
}

export function hasAnyCamelFinished(gameState: GameState): boolean {
  return gameState.camels.some(
    (camel) => camel.kind === 'racer' && camel.position >= gameState.finishLine,
  )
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

  const direction = movingCamel.kind === 'donkey' ? -1 : 1
  const rawDestination = camelGroup.sourcePosition + steps * direction
  const clampedDestination = Math.max(0, Math.min(rawDestination, gameState.finishLine))
  const trap = withoutMovingGroup.board.find(
    (space) => space.index === clampedDestination,
  )?.trap
  // Dune-loop crest rule: stopping on a dune crest slides the group one more
  // space downhill in its travel direction. A trap on the space takes priority.
  const crestSlide =
    !trap && isCrestSpace(gameState.mapId, clampedDestination, gameState.finishLine)
  const destinationPosition = trap
    ? clampedDestination + trap.effect
    : crestSlide
      ? clampedDestination + direction
      : rawDestination
  const stateBeforePlacing = trap
    ? {
        ...withoutMovingGroup,
        players: withoutMovingGroup.players.map((player) =>
          player.id === trap.ownerPlayerId ? { ...player, coins: player.coins + 1 } : player,
        ),
      }
    : withoutMovingGroup
  const placedState = placeCamelGroupOnDestination(
    stateBeforePlacing,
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
  const entityLabel = movingCamel.kind === 'donkey' ? 'Lừa' : 'Lạc đà'
  const directionText = movingCamel.kind === 'donkey' ? ' lùi' : ''
  let loggedState = addGameLog(
    movedState,
    `${entityLabel} ${movingCamel.name} đi${directionText} ${steps} ô${carryingText}.`,
    'movement',
  )

  if (trap) {
    const trapOwnerName =
      gameState.players.find((player) => player.id === trap.ownerPlayerId)?.name ?? 'Chủ bẫy'

    loggedState = addGameLog(
      loggedState,
      `${entityLabel} ${movingCamel.name} dính bẫy ${trap.effect === 1 ? 'ốc đảo và tiến thêm 1 ô' : 'ảo ảnh và lùi 1 ô'}. ${trapOwnerName} nhận 1 xu.`,
      'movement',
    )
  }

  if (crestSlide) {
    loggedState = addGameLog(
      loggedState,
      `${entityLabel} ${movingCamel.name} dừng trên đỉnh cồn cát và trượt xuống dốc thêm 1 ô.`,
      'movement',
    )
  }

  return hasAnyCamelFinished(loggedState)
    ? {
        ...loggedState,
        gamePhase: 'final-scoring',
      }
    : loggedState
}

function syncCamelPositionsToBoard(gameState: GameState): GameState {
  const camelPositions = new Map<CamelId, number>()

  gameState.board.forEach((space) => {
    space.camels.forEach((camelId) => {
      camelPositions.set(camelId, space.index)
    })
  })

  return {
    ...gameState,
    camels: gameState.camels.map((camel) => ({
      ...camel,
      position: camelPositions.get(camel.id) ?? camel.position,
    })),
  }
}

function normalizeStack(
  camels: Camel[],
  stackId: string | null,
  remainingCamelIds: CamelId[],
): Camel[] {
  if (!stackId) {
    return camels
  }

  const remainingStackMembers = camels
    .filter((camel) => remainingCamelIds.includes(camel.id) && camel.stackId === stackId)
    .sort((left, right) => left.stackIndex - right.stackIndex)
  const normalizedStackId = remainingStackMembers.length > 1 ? stackId : null
  const stackIndexByCamel = new Map(
    remainingStackMembers.map((camel, stackIndex) => [camel.id, stackIndex]),
  )

  return camels.map((camel) =>
    stackIndexByCamel.has(camel.id)
      ? {
          ...camel,
          stackId: normalizedStackId,
          stackIndex: stackIndexByCamel.get(camel.id) ?? 0,
        }
      : camel,
  )
}

function createStackId(lowerCamelId: CamelId, upperCamelId: CamelId | 'moving'): string {
  return `stack-${lowerCamelId}-${upperCamelId}`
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
