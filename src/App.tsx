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
  fetchRoomState,
  getOrCreateClientId,
  getSavedRoomPlayerId,
  getRoomIdFromUrl,
  isValidRoomId,
  normalizeRoomId,
  publishRoomState,
  saveRoomPlayerId,
  saveRoomSpectator,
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
  const clientIdRef = useRef(getOrCreateClientId())
  const [localPlayerId, setLocalPlayerId] = useState<PlayerId | null>(() => {
    const roomId = getRoomIdFromUrl()

    return roomId ? getSavedRoomPlayerId(roomId) : null
  })
  const applyingRemoteStateRef = useRef(false)

  const currentPlayer = game?.players[game.currentPlayerIndex]
  const isAITurn = Boolean(currentPlayer?.isAI && game?.gamePhase === 'playing')
  const isCorrectLocalPlayer =
    !multiplayerRoomId || (Boolean(localPlayerId) && currentPlayer?.id === localPlayerId)
  const selectedLocalPlayer =
    localPlayerId && game?.players.some((player) => player.id === localPlayerId && !player.isAI)
      ? localPlayerId
      : null

  const showToast = useCallback((message: string) => {
    const id = Date.now()

    setToasts((currentToasts) => [...currentToasts, { id, message }])
    window.setTimeout(() => {
      setToasts((currentToasts) => currentToasts.filter((toast) => toast.id !== id))
    }, 2800)
  }, [])

  const publishMultiplayerState = useCallback(
    (nextGame: GameState, nextLastDiceRoll: DiceRoll | null) => {
      if (!multiplayerRoomId || applyingRemoteStateRef.current) {
        return
      }

      void publishRoomState(multiplayerRoomId, nextGame, nextLastDiceRoll)
        .then((roomState) => setRoomVersion(roomState.version))
        .catch(() => showToast('Không thể đồng bộ phòng chơi.'))
    },
    [multiplayerRoomId, showToast],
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

  function startGame(playerSetups: PlayerSetup[], finishLine: number, mapId: MapId) {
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

  function handleScoreLeg() {
    if (!isCorrectLocalPlayer) {
      return
    }

    commitGameAction((currentGame) => scoreLegBets(currentGame), 'Đã tính điểm chặng.')
    setLastDiceRoll(null)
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
    if (!window.confirm('Đặt lại ván đua và xóa ván đã lưu?')) {
      return
    }

    clearSavedGameState()
    if (multiplayerRoomId) {
      void clearRoomState(multiplayerRoomId).catch(() => undefined)
      clearRoomPlayerId(multiplayerRoomId)
      saveRoomSpectator(multiplayerRoomId, false)
    }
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

    if (multiplayerRoomId) {
      if (playerId) {
        saveRoomPlayerId(multiplayerRoomId, playerId)
      } else {
        clearRoomPlayerId(multiplayerRoomId)
      }
      saveRoomSpectator(multiplayerRoomId, false)
    }
  }

  function handleCreateMultiplayerRoom() {
    const roomId = createRoomId()
    window.history.replaceState(null, '', createRoomUrl(roomId))
    setMultiplayerRoomId(roomId)
    saveRoomSpectator(roomId, false)
    setLocalPlayerId(getSavedRoomPlayerId(roomId))
    setRoomVersion(0)
    showToast('Đã tạo phòng chơi. Hãy gửi liên kết cho bạn.')
  }

  function handleJoinMultiplayerRoom(roomId: string) {
    const normalizedRoomId = normalizeRoomId(roomId)

    if (!isValidRoomId(normalizedRoomId)) {
      showToast('Mã phòng không hợp lệ.')
      return
    }

    window.history.replaceState(null, '', createRoomUrl(normalizedRoomId))
    setMultiplayerRoomId(normalizedRoomId)
    setLocalPlayerId(getSavedRoomPlayerId(normalizedRoomId))
    saveRoomSpectator(normalizedRoomId, false)
    setRoomVersion(0)
    showToast('Đã vào phòng chơi.')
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
          localPlayerId,
          null,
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
  }, [localPlayerId, multiplayerRoomId, roomVersion, showToast])

  useEffect(() => {
    if (
      !game ||
      view !== 'game' ||
      !currentPlayer?.isAI ||
      game.gamePhase !== 'playing'
    ) {
      return
    }

    const timeoutId = window.setTimeout(() => {
      commitGameAction(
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
    commitGameAction,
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
          canLocalPlayerAct={isCorrectLocalPlayer}
          onSelectLocalPlayer={setLocalRoomPlayer}
          onBackToSetup={() => setView('setup')}
          onRollDice={handleRollDice}
          onScoreLeg={handleScoreLeg}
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
          localPlayerId={localPlayerId}
          onCreateMultiplayerRoom={handleCreateMultiplayerRoom}
          onJoinMultiplayerRoom={handleJoinMultiplayerRoom}
          onCopyMultiplayerLink={handleCopyMultiplayerLink}
          onSelectLocalPlayer={setLocalRoomPlayer}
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
