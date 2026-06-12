import { useCallback, useEffect, useRef, useState } from 'react'
import { GameScreen } from './components/GameScreen'
import { HomeScreen } from './components/HomeScreen'
import { performAIAction } from './game/ai'
import { scoreLegBets, takeLegBetTicket } from './game/betting'
import { createInitialGameState } from './game/createInitialGame'
import { rollDiceForCurrentPlayer } from './game/dice'
import { placeFinalBet } from './game/finalBetting'
import { formatTrapEffect, placeTrap } from './game/traps'
import type { BoardTrap } from './types/game'
import {
  clearSavedGameState,
  hasSavedGameState,
  hydrateGameState,
  loadSavedGameState,
  saveGameState,
} from './game/persistence'
import {
  clearRoomPlayerId,
  clearRoomState,
  createRoomId,
  createRoomUrl,
  fetchRoomLobby,
  fetchRoomState,
  getOrCreateClientId,
  getSavedRoomPlayerId,
  getSavedRoomSpectator,
  getRoomIdFromUrl,
  isValidRoomId,
  normalizeRoomId,
  publishRoomState,
  saveRoomPlayerId,
  saveRoomSpectator,
  type MultiplayerRoomSummary,
  type RoomPresenceEntry,
} from './game/multiplayer'
import type { AppView, DiceRoll, FinalBetType, GameState, MapId, PlayerId, PlayerSetup, RacingCamelId } from './types/game'

interface Toast {
  id: number
  message: string
}

function App() {
  const [view, setView] = useState<AppView>('setup')
  const [game, setGame] = useState<GameState | null>(null)
  const [undoGame, setUndoGame] = useState<GameState | null>(null)
  const [lastDiceRoll, setLastDiceRoll] = useState<DiceRoll | null>(null)
  const [hasSavedGame, setHasSavedGame] = useState(() => hasSavedGameState())
  const [toasts, setToasts] = useState<Toast[]>([])
  const [multiplayerRoomId, setMultiplayerRoomId] = useState(() => getRoomIdFromUrl())
  const [roomVersion, setRoomVersion] = useState(0)
  const [roomPresence, setRoomPresence] = useState<RoomPresenceEntry[]>([])
  const [lobbyRooms, setLobbyRooms] = useState<MultiplayerRoomSummary[]>([])
  const [isLobbyLoading, setIsLobbyLoading] = useState(false)
  const [lobbyError, setLobbyError] = useState<string | null>(null)
  const [isSpectator, setIsSpectator] = useState(() => {
    const roomId = getRoomIdFromUrl()

    return roomId ? getSavedRoomSpectator(roomId) : false
  })
  const clientIdRef = useRef(getOrCreateClientId())
  const spectatorName = `Khán giả ${clientIdRef.current.slice(-4)}`
  const [localPlayerId, setLocalPlayerId] = useState<PlayerId | null>(() => {
    const roomId = getRoomIdFromUrl()

    return roomId ? getSavedRoomPlayerId(roomId) : null
  })
  const applyingRemoteStateRef = useRef(false)

  const currentPlayer = game?.players[game.currentPlayerIndex]
  const isAITurn = Boolean(currentPlayer?.isAI && game?.gamePhase === 'playing')
  const isCorrectLocalPlayer =
    !multiplayerRoomId || (!isSpectator && Boolean(localPlayerId) && currentPlayer?.id === localPlayerId)
  const selectedLocalPlayer =
    localPlayerId && game?.players.some((player) => player.id === localPlayerId && !player.isAI)
      ? localPlayerId
      : null
  const roomAiDriverClientId =
    roomPresence.length > 0
      ? [...roomPresence]
          .filter((entry) => !entry.spectatorName)
          .sort((left, right) => left.clientId.localeCompare(right.clientId))[0]?.clientId
      : clientIdRef.current
  const canDriveAITurn =
    !multiplayerRoomId || (!isSpectator && roomAiDriverClientId === clientIdRef.current)

  const showToast = useCallback((message: string) => {
    const id = Date.now()

    setToasts((currentToasts) => [...currentToasts, { id, message }])
    window.setTimeout(() => {
      setToasts((currentToasts) => currentToasts.filter((toast) => toast.id !== id))
    }, 2800)
  }, [])

  const refreshRoomLobby = useCallback(async () => {
    setIsLobbyLoading(true)

    try {
      const rooms = await fetchRoomLobby()
      setLobbyRooms(rooms)
      setLobbyError(null)
    } catch {
      setLobbyRooms([])
      setLobbyError('Sảnh phòng chỉ hoạt động khi chạy bằng npm run host.')
    } finally {
      setIsLobbyLoading(false)
    }
  }, [])

  const publishMultiplayerState = useCallback(
    (nextGame: GameState, nextLastDiceRoll: DiceRoll | null) => {
      if (!multiplayerRoomId || isSpectator || applyingRemoteStateRef.current) {
        return
      }

      void publishRoomState(multiplayerRoomId, nextGame, nextLastDiceRoll)
        .then((roomState) => setRoomVersion(roomState.version))
        .catch(() => showToast('Không thể đồng bộ phòng chơi.'))
    },
    [isSpectator, multiplayerRoomId, showToast],
  )

  const applyGameState = useCallback(
    (nextGame: GameState, nextLastDiceRoll: DiceRoll | null) => {
      setGame(nextGame)
      setLastDiceRoll(nextLastDiceRoll)
      saveGameState(nextGame)
      setHasSavedGame(true)
      publishMultiplayerState(nextGame, nextLastDiceRoll)
    },
    [publishMultiplayerState],
  )

  const commitGameAction = useCallback(
    (
      producer: (currentGame: GameState) => GameState,
      toastMessage: string | ((nextGame: GameState) => string),
    ) => {
      if (!game || !isCorrectLocalPlayer) {
        return
      }

      const nextGame = producer(game)

      if (nextGame === game) {
        return
      }

      setUndoGame(nextGame.gamePhase === 'game-over' ? null : game)
      applyGameState(nextGame, lastDiceRoll)
      showToast(typeof toastMessage === 'function' ? toastMessage(nextGame) : toastMessage)
    },
    [applyGameState, game, isCorrectLocalPlayer, lastDiceRoll, showToast],
  )

  const commitSystemGameAction = useCallback(
    (
      producer: (currentGame: GameState) => GameState,
      toastMessage: string | ((nextGame: GameState) => string),
    ) => {
      if (!game) {
        return
      }

      const nextGame = producer(game)

      if (nextGame === game) {
        return
      }

      setUndoGame(nextGame.gamePhase === 'game-over' ? null : game)
      applyGameState(nextGame, lastDiceRoll)
      showToast(typeof toastMessage === 'function' ? toastMessage(nextGame) : toastMessage)
    },
    [applyGameState, game, lastDiceRoll, showToast],
  )

  function startGame(playerSetups: PlayerSetup[], finishLine: number, mapId: MapId) {
    if (multiplayerRoomId && isSpectator) {
      showToast('Khán giả không thể bắt đầu ván.')
      return
    }

    if (
      hasSavedGame &&
      !window.confirm('Bắt đầu ván mới sẽ ghi đè ván đã lưu. Bạn muốn tiếp tục?')
    ) {
      return
    }

    const nextGame = createInitialGameState(playerSetups, finishLine, mapId)

    setUndoGame(null)
    setView('game')
    if (
      multiplayerRoomId &&
      localPlayerId &&
      !nextGame.players.some((player) => player.id === localPlayerId && !player.isAI)
    ) {
      setLocalRoomPlayer(null)
    }
    applyGameState(nextGame, null)
    showToast('Đã bắt đầu ván mới và lưu lại.')
  }

  function continueSavedGame() {
    if (multiplayerRoomId && isSpectator) {
      showToast('Khán giả không thể tải ván vào phòng.')
      return
    }

    const savedGame = loadSavedGameState()

    if (!savedGame) {
      clearSavedGameState()
      setHasSavedGame(false)
      showToast('Không thể tải ván đã lưu.')
      return
    }

    setUndoGame(null)
    setView('game')
    if (
      multiplayerRoomId &&
      localPlayerId &&
      !savedGame.players.some((player) => player.id === localPlayerId && !player.isAI)
    ) {
      setLocalRoomPlayer(null)
    }
    applyGameState(savedGame, null)
    showToast('Đã tải ván đã lưu.')
  }

  function handleRollDice() {
    if (!game || game.gamePhase !== 'playing' || !isCorrectLocalPlayer) {
      return
    }

    const result = rollDiceForCurrentPlayer(game)
    const diceRoll = result.diceRoll

    if (!diceRoll) {
      return
    }

    const camelName = game.camels.find((camel) => camel.id === diceRoll.camelId)?.name ?? diceRoll.camelId

    setUndoGame(result.gameState.gamePhase === 'game-over' ? null : game)
    applyGameState(result.gameState, diceRoll)
    showToast(
      result.gameState.gamePhase === 'game-over'
        ? `🎲 ${camelName} tung được ${diceRoll.value}. Ván chơi đã kết thúc!`
        : `🎲 ${camelName} tung được ${diceRoll.value}!`,
    )
  }

  function handleTakeLegBet(camelId: RacingCamelId) {
    commitGameAction(
      (currentGame) =>
        takeLegBetTicket(
          currentGame,
          currentGame.players[currentGame.currentPlayerIndex].id,
          camelId,
        ),
      'Đã đặt cược.',
    )
  }

  function handlePlaceFinalBet(camelId: RacingCamelId, type: FinalBetType) {
    commitGameAction(
      (currentGame) =>
        placeFinalBet(
          currentGame,
          currentGame.players[currentGame.currentPlayerIndex].id,
          camelId,
          type,
        ),
      'Đã đặt cược.',
    )
  }

  function handlePlaceTrap(spaceIndex: number, effect: BoardTrap['effect']) {
    commitGameAction(
      (currentGame) =>
        placeTrap(
          currentGame,
          currentGame.players[currentGame.currentPlayerIndex].id,
          spaceIndex,
          effect,
        ),
      `Đã đặt bẫy ${formatTrapEffect(effect)} tại ô ${spaceIndex}.`,
    )
  }

  function handleUndo() {
    if (!undoGame || game?.gamePhase === 'game-over' || !isCorrectLocalPlayer) {
      return
    }

    setUndoGame(null)
    applyGameState(undoGame, null)
    showToast('Đã hoàn tác.')
  }

  function handleResetGame() {
    if (multiplayerRoomId && isSpectator) {
      showToast('Khán giả không thể đặt lại phòng chơi.')
      return
    }

    if (!window.confirm('Đặt lại ván đua và xóa ván đã lưu?')) {
      return
    }

    clearSavedGameState()
    if (multiplayerRoomId) {
      void clearRoomState(multiplayerRoomId).catch(() => undefined)
      clearRoomPlayerId(multiplayerRoomId)
      saveRoomSpectator(multiplayerRoomId, false)
    }
    setIsSpectator(false)
    setGame(null)
    setUndoGame(null)
    setLastDiceRoll(null)
    setView('setup')
    setHasSavedGame(false)
    setLocalPlayerId(null)
    setRoomPresence([])
    showToast('Đã đặt lại ván chơi.')
  }

  function setLocalRoomPlayer(playerId: PlayerId | null) {
    setLocalPlayerId(playerId)
    setIsSpectator(false)

    if (multiplayerRoomId) {
      if (playerId) {
        saveRoomPlayerId(multiplayerRoomId, playerId)
      } else {
        clearRoomPlayerId(multiplayerRoomId)
      }
      saveRoomSpectator(multiplayerRoomId, false)
    }
  }

  function becomeSpectator() {
    setIsSpectator(true)
    setLocalPlayerId(null)

    if (multiplayerRoomId) {
      clearRoomPlayerId(multiplayerRoomId)
      saveRoomSpectator(multiplayerRoomId, true)
    }
    showToast('Bạn đang xem với tư cách khán giả.')
  }

  function handleCreateMultiplayerRoom() {
    const roomId = createRoomId()
    window.history.replaceState(null, '', createRoomUrl(roomId))
    setMultiplayerRoomId(roomId)
    setIsSpectator(false)
    saveRoomSpectator(roomId, false)
    setLocalPlayerId(getSavedRoomPlayerId(roomId))
    setRoomVersion(0)
    void refreshRoomLobby()
    showToast('Đã tạo phòng chơi. Hãy gửi liên kết cho bạn.')
  }

  function handleJoinMultiplayerRoom(roomId: string, asSpectator = false) {
    const normalizedRoomId = normalizeRoomId(roomId)

    if (!isValidRoomId(normalizedRoomId)) {
      showToast('Mã phòng không hợp lệ.')
      return
    }

    window.history.replaceState(null, '', createRoomUrl(normalizedRoomId))
    setMultiplayerRoomId(normalizedRoomId)
    setIsSpectator(asSpectator)
    setLocalPlayerId(asSpectator ? null : getSavedRoomPlayerId(normalizedRoomId))
    saveRoomSpectator(normalizedRoomId, asSpectator)
    if (asSpectator) {
      clearRoomPlayerId(normalizedRoomId)
    }
    setRoomVersion(0)
    void refreshRoomLobby()
    showToast(asSpectator ? 'Đã vào phòng với tư cách khán giả.' : 'Đã vào phòng chơi.')
  }

  function handleCopyMultiplayerLink() {
    if (!multiplayerRoomId) {
      return
    }

    const roomUrl = createRoomUrl(multiplayerRoomId)
    void navigator.clipboard?.writeText(roomUrl)
    showToast('Đã sao chép liên kết phòng.')
  }

  useEffect(() => {
    if (!multiplayerRoomId) {
      return
    }

    const activeRoomId = multiplayerRoomId
    let isStopped = false

    async function pullRoomState() {
      try {
        const remoteState = await fetchRoomState(
          activeRoomId,
          clientIdRef.current,
          isSpectator ? null : localPlayerId,
          isSpectator ? spectatorName : null,
        )

        if (isStopped) {
          return
        }

        // Presence changes even when the game state doesn't, so apply it
        // before the version check.
        setRoomPresence(remoteState.presence ?? [])

        if (remoteState.version <= roomVersion) {
          return
        }

        setRoomVersion(remoteState.version)

        const remoteGame = remoteState.game ? hydrateGameState(remoteState.game) : null

        if (remoteGame) {
          applyingRemoteStateRef.current = true
          setGame(remoteGame)
          setLastDiceRoll(remoteState.lastDiceRoll)
          setUndoGame(null)
          setView('game')
          saveGameState(remoteGame)
          setHasSavedGame(true)
          window.setTimeout(() => {
            applyingRemoteStateRef.current = false
          }, 0)
        }
      } catch {
        if (!isStopped) {
          showToast('Không thể tải phòng chơi.')
        }
      }
    }

    void pullRoomState()
    const intervalId = window.setInterval(pullRoomState, 1200)

    return () => {
      isStopped = true
      window.clearInterval(intervalId)
    }
  }, [isSpectator, localPlayerId, multiplayerRoomId, roomVersion, showToast, spectatorName])

  useEffect(() => {
    if (view !== 'setup') {
      return
    }

    const initialTimeoutId = window.setTimeout(() => {
      void refreshRoomLobby()
    }, 0)
    const intervalId = window.setInterval(() => {
      void refreshRoomLobby()
    }, 4000)

    return () => {
      window.clearTimeout(initialTimeoutId)
      window.clearInterval(intervalId)
    }
  }, [refreshRoomLobby, view])

  useEffect(() => {
    if (!game || view !== 'game' || game.gamePhase !== 'leg-scoring') {
      return
    }

    const timeoutId = window.setTimeout(() => {
      commitSystemGameAction((currentGame) => scoreLegBets(currentGame), 'Đã tự động tính điểm chặng.')
      setLastDiceRoll(null)
    }, 0)

    return () => window.clearTimeout(timeoutId)
  }, [commitSystemGameAction, game, view])

  useEffect(() => {
    if (
      !game ||
      view !== 'game' ||
      !currentPlayer?.isAI ||
      game.gamePhase !== 'playing' ||
      !canDriveAITurn
    ) {
      return
    }

    const timeoutId = window.setTimeout(() => {
      commitSystemGameAction(
        (currentGame) => {
          const activePlayer = currentGame.players[currentGame.currentPlayerIndex]

          if (
            currentGame.gamePhase !== 'playing' ||
            !activePlayer?.isAI ||
            activePlayer.id !== currentPlayer.id
          ) {
            return currentGame
          }

          return performAIAction(currentGame)
        },
        (nextGame) => (nextGame.gamePhase === 'game-over' ? 'Ván chơi đã kết thúc.' : `${currentPlayer.name} đã hành động.`),
      )
    }, 700)

    return () => window.clearTimeout(timeoutId)
  }, [
    canDriveAITurn,
    commitSystemGameAction,
    currentPlayer?.id,
    currentPlayer?.isAI,
    currentPlayer?.name,
    game,
    view,
  ])

  return (
    <>
      {view === 'game' && game ? (
        <GameScreen
          game={game}
          lastDiceRoll={lastDiceRoll}
          canUndo={Boolean(undoGame) && game.gamePhase !== 'game-over' && isCorrectLocalPlayer}
          isAITurn={isAITurn}
          multiplayerRoomId={multiplayerRoomId}
          localPlayerId={selectedLocalPlayer}
          roomPresence={roomPresence}
          isSpectator={isSpectator}
          canLocalPlayerAct={isCorrectLocalPlayer}
          canResetGame={!multiplayerRoomId || !isSpectator}
          onSelectLocalPlayer={setLocalRoomPlayer}
          onBecomeSpectator={becomeSpectator}
          onBackToSetup={() => setView('setup')}
          onRollDice={handleRollDice}
          onTakeLegBet={handleTakeLegBet}
          onPlaceFinalBet={handlePlaceFinalBet}
          onPlaceTrap={handlePlaceTrap}
          onUndo={handleUndo}
          onResetGame={handleResetGame}
        />
      ) : (
        <HomeScreen
          hasSavedGame={hasSavedGame}
          onContinueSavedGame={continueSavedGame}
          onStartGame={startGame}
          multiplayerRoomId={multiplayerRoomId}
          multiplayerRoomUrl={multiplayerRoomId ? createRoomUrl(multiplayerRoomId) : null}
          roomDeviceCount={multiplayerRoomId ? roomPresence.length : 0}
          roomPresence={roomPresence}
          lobbyRooms={lobbyRooms}
          isLobbyLoading={isLobbyLoading}
          lobbyError={lobbyError}
          localPlayerId={localPlayerId}
          isSpectator={isSpectator}
          onCreateMultiplayerRoom={handleCreateMultiplayerRoom}
          onJoinMultiplayerRoom={handleJoinMultiplayerRoom}
          onRefreshRoomLobby={refreshRoomLobby}
          onCopyMultiplayerLink={handleCopyMultiplayerLink}
          onSelectLocalPlayer={setLocalRoomPlayer}
          onBecomeSpectator={becomeSpectator}
        />
      )}
      <ToastStack toasts={toasts} />
    </>
  )
}

function ToastStack({ toasts }: { toasts: Toast[] }) {
  return (
    <div className="fixed bottom-4 right-4 z-[60] grid max-w-sm gap-2" aria-live="polite">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="toast-enter console-card flex items-center gap-3 px-5 py-3.5 text-sm font-bold"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/10 text-base">✨</span>
          {toast.message}
        </div>
      ))}
    </div>
  )
}

export default App
