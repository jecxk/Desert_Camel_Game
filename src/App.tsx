import { useCallback, useEffect, useState } from 'react'
import { GameScreen } from './components/GameScreen'
import { HomeScreen } from './components/HomeScreen'
import { performAIAction } from './game/ai'
import { scoreLegBets, takeLegBetTicket } from './game/betting'
import { createInitialGameState } from './game/createInitialGame'
import { rollDiceForCurrentPlayer } from './game/dice'
import { placeFinalBet } from './game/finalBetting'
import {
  clearSavedGameState,
  hasSavedGameState,
  loadSavedGameState,
  saveGameState,
} from './game/persistence'
import type { AppView, DiceRoll, FinalBetType, GameState, PlayerSetup, RacingCamelId } from './types/game'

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

  const currentPlayer = game?.players[game.currentPlayerIndex]
  const isAITurn = Boolean(currentPlayer?.isAI && game?.gamePhase === 'playing')

  const showToast = useCallback((message: string) => {
    const id = Date.now()

    setToasts((currentToasts) => [...currentToasts, { id, message }])
    window.setTimeout(() => {
      setToasts((currentToasts) => currentToasts.filter((toast) => toast.id !== id))
    }, 2800)
  }, [])

  const commitGameAction = useCallback(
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
      setGame(nextGame)
      saveGameState(nextGame)
      setHasSavedGame(true)
      showToast(typeof toastMessage === 'function' ? toastMessage(nextGame) : toastMessage)
    },
    [game, showToast],
  )

  function startGame(playerSetups: PlayerSetup[]) {
    if (
      hasSavedGame &&
      !window.confirm('Bắt đầu ván mới sẽ ghi đè ván đã lưu. Bạn muốn tiếp tục?')
    ) {
      return
    }

    const nextGame = createInitialGameState(playerSetups)

    setGame(nextGame)
    setUndoGame(null)
    setLastDiceRoll(null)
    setView('game')
    saveGameState(nextGame)
    setHasSavedGame(true)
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

    setGame(savedGame)
    setUndoGame(null)
    setLastDiceRoll(null)
    setView('game')
    setHasSavedGame(true)
    showToast('Đã tải ván đã lưu.')
  }

  function handleRollDice() {
    commitGameAction((currentGame) => {
      const result = rollDiceForCurrentPlayer(currentGame)
      setLastDiceRoll(result.diceRoll)

      return result.gameState
    }, (nextGame) => (nextGame.gamePhase === 'game-over' ? 'Ván chơi đã kết thúc.' : 'Đã tung xúc xắc.'))
  }

  function handleScoreLeg() {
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

  function handleUndo() {
    if (!undoGame || game?.gamePhase === 'game-over') {
      return
    }

    setGame(undoGame)
    setUndoGame(null)
    setLastDiceRoll(null)
    saveGameState(undoGame)
    setHasSavedGame(true)
    showToast('Đã hoàn tác.')
  }

  function handleResetGame() {
    if (!window.confirm('Đặt lại ván đua và xóa ván đã lưu?')) {
      return
    }

    clearSavedGameState()
    setGame(null)
    setUndoGame(null)
    setLastDiceRoll(null)
    setView('setup')
    setHasSavedGame(false)
    showToast('Đã đặt lại ván chơi.')
  }

  useEffect(() => {
    if (!game || view !== 'game' || !currentPlayer?.isAI || game.gamePhase !== 'playing') {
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
  }, [commitGameAction, currentPlayer?.id, currentPlayer?.isAI, currentPlayer?.name, game, view])

  return (
    <>
      {view === 'game' && game ? (
        <GameScreen
          game={game}
          lastDiceRoll={lastDiceRoll}
          canUndo={Boolean(undoGame) && game.gamePhase !== 'game-over'}
          isAITurn={isAITurn}
          onBackToSetup={() => setView('setup')}
          onRollDice={handleRollDice}
          onScoreLeg={handleScoreLeg}
          onTakeLegBet={handleTakeLegBet}
          onPlaceFinalBet={handlePlaceFinalBet}
          onUndo={handleUndo}
          onResetGame={handleResetGame}
        />
      ) : (
        <HomeScreen
          hasSavedGame={hasSavedGame}
          onContinueSavedGame={continueSavedGame}
          onStartGame={startGame}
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
          className="rounded-2xl bg-stone-950 px-4 py-3 text-sm font-black text-amber-100 shadow-[0_18px_45px_rgba(0,0,0,0.25)]"
        >
          {toast.message}
        </div>
      ))}
    </div>
  )
}

export default App
