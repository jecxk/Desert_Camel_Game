import { getCurrentPlayer, getLastCamel, getLeadingCamel, isRacingCamel } from '../game/createInitialGame'
import { isCrestSpace } from '../game/maps'
import {
  getOnlinePlayerIds,
  type RoomPresenceEntry,
} from '../game/multiplayer'
import { formatTrapEffect, getValidTrapSpaces } from '../game/traps'
import type { BoardTrap } from '../types/game'
import { ErrorBoundary } from './ErrorBoundary'
import { HowToPlayGuide } from './HowToPlayGuide'
import { Modal } from './Modal'
import type {
  Camel,
  DiceRoll,
  FinalBetResult,
  FinalBetType,
  GameLogCategory,
  GameState,
  LegBetResult,
  PlayerId,
  RacingCamelId,
} from '../types/game'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { buildBoardLayout } from './mapLayouts'

// BoxGeometry face order: +x,-x,+y,-y,+z,-z -> values 1,1,2,2,3,3
const FACE_VALUES = [1, 1, 2, 2, 3, 3]

function makeFaceTexture(value: number, accent: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#fdf6e3'
  ctx.fillRect(0, 0, 256, 256)
  ctx.strokeStyle = accent
  ctx.lineWidth = 14
  ctx.strokeRect(10, 10, 236, 236)
  ctx.fillStyle = '#3a302c'
  const pip = (x: number, y: number) => {
    ctx.beginPath()
    ctx.arc(x, y, 26, 0, Math.PI * 2)
    ctx.fill()
  }
  if (value === 1) {
    pip(128, 128)
  } else if (value === 2) {
    pip(80, 80)
    pip(176, 176)
  } else {
    pip(64, 64)
    pip(128, 128)
    pip(192, 192)
  }
  return new THREE.CanvasTexture(canvas)
}

interface GameScreenProps {
  game: GameState
  lastDiceRoll: DiceRoll | null
  onBackToSetup: () => void
  onRollDice: () => void
  onScoreLeg: () => void
  onTakeLegBet: (camelId: RacingCamelId) => void
  onPlaceFinalBet: (camelId: RacingCamelId, type: FinalBetType) => void
  onPlaceTrap: (spaceIndex: number, effect: BoardTrap['effect']) => void
  canUndo: boolean
  isAITurn: boolean
  multiplayerRoomId: string | null
  localPlayerId: PlayerId | null
  roomPresence: RoomPresenceEntry[]
  isSpectator: boolean
  canLocalPlayerAct: boolean
  canResetGame: boolean
  onSelectLocalPlayer: (playerId: PlayerId) => void
  onBecomeSpectator: () => void
  onUndo: () => void
  onResetGame: () => void
}

export function GameScreen({
  game,
  lastDiceRoll,
  onBackToSetup,
  onRollDice,
  onScoreLeg,
  onTakeLegBet,
  onPlaceFinalBet,
  onPlaceTrap,
  canUndo,
  isAITurn,
  multiplayerRoomId,
  localPlayerId,
  roomPresence,
  isSpectator,
  canLocalPlayerAct,
  canResetGame,
  onSelectLocalPlayer,
  onBecomeSpectator,
  onUndo,
  onResetGame,
}: GameScreenProps) {
  const [finalBetModalType, setFinalBetModalType] = useState<FinalBetType | null>(null)
  const [showLegSummary, setShowLegSummary] = useState(false)
  const [showFinalSummary, setShowFinalSummary] = useState(false)
  const [showHowToPlay, setShowHowToPlay] = useState(false)
  const [showTrapModal, setShowTrapModal] = useState(false)
  const [trapEffect, setTrapEffect] = useState<BoardTrap['effect']>(1)
  const [logFilter, setLogFilter] = useState<GameLogCategory | 'all'>('all')
  const currentPlayer = getCurrentPlayer(game)
  const leadingCamel = getLeadingCamel(game)
  const lastCamel = getLastCamel(game)
  const camelById = useMemo(() => new Map(game.camels.map((camel) => [camel.id, camel])), [game.camels])
  const playerRanking = [...game.players].sort((left, right) => right.coins - left.coins)
  const newestLogEntries = [...game.gameLog]
    .filter((entry) => logFilter === 'all' || entry.category === logFilter)
    .reverse()
  const identityDisabledReason = getIdentityDisabledReason(game, multiplayerRoomId, localPlayerId, isSpectator)
  const onlinePlayerIds = useMemo(() => getOnlinePlayerIds(roomPresence), [roomPresence])
  const canAct = game.gamePhase === 'playing' && !isAITurn && canLocalPlayerAct
  const validTrapSpaces = getValidTrapSpaces(game, currentPlayer.id)
  const [leftWidth, setLeftWidth] = useState(270)
  const [rightWidth, setRightWidth] = useState(320)
  // Non-null while the player is picking a trap tile directly on the 3D board
  const [pendingTrapEffect, setPendingTrapEffect] = useState<BoardTrap['effect'] | null>(null)

  return (
    <main className="game-screen flex h-screen flex-col overflow-hidden text-[var(--ink)]">
      <header className="z-30 flex shrink-0 flex-wrap items-center gap-x-6 gap-y-2 border-b border-[var(--line)] bg-[var(--panel)] px-4 py-2">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-[var(--console)] text-xl shadow-sm" aria-hidden="true">🐪</span>
            <div className="leading-none">
              <h1 className="text-xl font-black uppercase tracking-tight text-[var(--ink)]">Đua Lạc Đà</h1>
              <p className="mt-0.5 text-[0.7rem] font-bold uppercase tracking-[0.3em] text-[var(--ink-faint)]">Sa Mạc</p>
            </div>
          </div>

          <div className="flex items-center gap-6 border-l border-[var(--line)] pl-6">
            <div>
              <p className="text-[0.6rem] font-bold uppercase tracking-[0.16em] text-[var(--ink-faint)]">Chặng</p>
              <p className="mono text-xl font-extrabold leading-none text-[var(--leaf-deep)]">
                {String(game.currentLeg).padStart(2, '0')}
              </p>
            </div>
            <div>
              <p className="text-[0.6rem] font-bold uppercase tracking-[0.16em] text-[var(--ink-faint)]">Trạng thái</p>
              <p className="text-base font-extrabold uppercase leading-none text-[var(--leaf-deep)]">
                {formatGamePhase(game.gamePhase)}
              </p>
            </div>
          </div>

          <div className="ml-auto flex flex-wrap items-center gap-1.5">
            <button className="soft-button" type="button" onClick={() => setShowHowToPlay(true)}>
              📖 Cách chơi
            </button>
            <button
              className="soft-button"
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              aria-label="Hoàn tác hành động gần nhất"
              title={canUndo ? 'Hoàn tác hành động gần nhất.' : 'Hiện chưa thể hoàn tác.'}
            >
              ↩️ Hoàn tác
            </button>
            <button
              className="soft-button"
              type="button"
              onClick={onResetGame}
              disabled={!canResetGame}
              aria-label="Đặt lại ván chơi và xóa ván đã lưu"
              title={canResetGame ? 'Đặt lại ván chơi và xóa ván đã lưu.' : 'Khán giả không thể đặt lại phòng chơi.'}
            >
              🔄 Đặt lại
            </button>
            <button className="soft-button" type="button" onClick={onBackToSetup}>
              ⚙️ Thiết lập
            </button>
            <button
              className="btn-tonal ml-1 inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-extrabold uppercase tracking-wide text-white"
              style={{ background: 'var(--leaf)', borderColor: 'var(--leaf-deep)' }}
              type="button"
              onClick={onBackToSetup}
            >
              🚪 Rời ván
            </button>
          </div>
        </header>

      <div
        className="grid min-h-0 flex-1 grid-cols-1"
        style={{ gridTemplateColumns: `${leftWidth}px 5px minmax(0,1fr) 5px ${rightWidth}px` }}
      >
        <aside className="fancy-scroll relative flex min-h-0 flex-col overflow-y-auto border-r border-[var(--line)] bg-[var(--panel)]">
          <Panel title="Người đang chơi" icon="👤" bodyClass="-mx-3 -mb-2.5">
            <CurrentPlayerCard
              currentPlayer={currentPlayer}
              game={game}
              camelById={camelById}
              isAITurn={isAITurn}
              multiplayerRoomId={multiplayerRoomId}
              localPlayerId={localPlayerId}
              isLocalSpectator={isSpectator}
              onlinePlayerIds={onlinePlayerIds}
            />
          </Panel>

          {multiplayerRoomId && (
            <Panel title="Bạn là ai?" icon="🪪">
              <PlayerIdentityPicker
                players={game.players}
                localPlayerId={localPlayerId}
                currentPlayerId={currentPlayer.id}
                onlinePlayerIds={onlinePlayerIds}
                isSpectator={isSpectator}
                onSelectLocalPlayer={onSelectLocalPlayer}
                onBecomeSpectator={onBecomeSpectator}
              />
            </Panel>
          )}

          <Panel title="Hành động" icon="⚡">
            <div className="grid gap-1.5">
              <ActionButton
                label="🎲 Tung xúc xắc"
                helper={canAct ? 'Chọn ngẫu nhiên một xúc xắc lạc đà, +1 xu.' : getDisabledReason(game.gamePhase, isAITurn, identityDisabledReason)}
                disabled={!canAct}
                tone="primary"
                onClick={onRollDice}
                ariaLabel="Tung ngẫu nhiên một xúc xắc lạc đà còn lại"
              />
              <ActionButton
                label="🎫 Lấy vé cược chặng"
                helper={canAct ? 'Chọn một vé trong khu cược.' : getDisabledReason(game.gamePhase, isAITurn, identityDisabledReason)}
                disabled={!canAct}
                tone="amber"
                ariaLabel="Lấy một vé cược chặng trong khu cược"
                onClick={() => {
                  document.getElementById('betting-market')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
                }}
              />
              <ActionButton
                label="🏆 Cược thắng chung cuộc"
                helper={canAct ? 'Được giữ nửa bí mật đến lúc tính điểm cuối.' : getDisabledReason(game.gamePhase, isAITurn, identityDisabledReason)}
                disabled={!canAct}
                tone="blue"
                onClick={() => setFinalBetModalType('winner')}
                ariaLabel="Mở cửa sổ cược thắng chung cuộc"
              />
              <ActionButton
                label="💀 Cược về cuối"
                helper={canAct ? 'Được giữ nửa bí mật đến lúc tính điểm cuối.' : getDisabledReason(game.gamePhase, isAITurn, identityDisabledReason)}
                disabled={!canAct}
                tone="purple"
                onClick={() => setFinalBetModalType('loser')}
                ariaLabel="Mở cửa sổ cược về cuối chung cuộc"
              />
              <ActionButton
                label="🌵 Đặt bẫy sa mạc"
                helper={
                  canAct
                    ? 'Đặt bẫy ốc đảo (+1) hoặc ảo ảnh (-1) lên một ô trống.'
                    : getDisabledReason(game.gamePhase, isAITurn, identityDisabledReason)
                }
                disabled={!canAct || validTrapSpaces.length === 0}
                tone="amber"
                onClick={() => setShowTrapModal(true)}
                ariaLabel="Mở cửa sổ đặt bẫy sa mạc"
              />
              <button
                className="btn-tonal rounded-lg px-3 py-2 text-sm text-white"
                style={{ background: 'var(--leaf)', color: '#fff' }}
                type="button"
                disabled={game.gamePhase !== 'leg-scoring' || !canLocalPlayerAct}
                onClick={onScoreLeg}
                title={
                  game.gamePhase === 'leg-scoring' && canLocalPlayerAct
                    ? 'Tính các vé cược chặng đang có.'
                    : identityDisabledReason ?? 'Khả dụng sau khi cả bảy xúc xắc đã được tung.'
                }
                aria-label="Tính điểm chặng hiện tại"
              >
                ✅ Tính điểm chặng
              </button>
            </div>
          </Panel>

          <Panel title="Tình trạng cuộc đua" icon="📊">
            <div className="grid gap-1.5 text-sm font-semibold">
              <StatusRow label="🥇 Dẫn đầu" camel={leadingCamel} tone="emerald" />
              <StatusRow label="🐌 Cuối đoàn" camel={lastCamel} tone="rose" />
              <div className="grid grid-cols-2 gap-1.5">
                <p className="note-card px-2.5 py-1.5 text-xs">🏆 Thắng: <strong>{game.finalWinnerBets.length}</strong></p>
                <p className="note-card px-2.5 py-1.5 text-xs">💀 Cuối: <strong>{game.finalLoserBets.length}</strong></p>
              </div>
            </div>
          </Panel>

          <Panel title="Tóm tắt luật" icon="📜">
            <RulesSummaryCard />
          </Panel>
        </aside>

        <ColumnResizer onResize={(dx) => setLeftWidth((w) => clampWidth(w + dx))} />

        <section className="fancy-scroll flex min-h-0 min-w-0 flex-col overflow-y-auto bg-[var(--page)]">
          {game.gamePhase === 'game-over' && game.finalScoringSummary && (
            <section className="console-card trophy-glow m-3 flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div>
                <p className="mono text-[0.64rem] font-bold uppercase tracking-[0.18em] text-[var(--honey)]">
                  🏁 kết thúc ván
                </p>
                <h2 className="text-xl font-extrabold text-[var(--console-ink)]">
                  🏆 {game.winner?.name ?? 'Không ai'} thắng!
                </h2>
              </div>
              <button
                className="btn-tonal px-4 py-2 text-sm"
                style={{ background: 'var(--honey)', color: '#3a302c', border: 'none' }}
                type="button"
                onClick={() => setShowFinalSummary(true)}
              >
                📊 Xem tính điểm cuối
              </button>
            </section>
          )}

          <Panel
            title="Đường đua"
            icon="🏜️"
            className="flex min-h-0 flex-1 flex-col"
            bodyClass="relative -mx-3 -mb-2.5 flex min-h-0 flex-1 flex-col"
          >
            <ErrorBoundary
              fallback={
                <BoardFallback
                  game={game}
                  camelById={camelById}
                  leadingCamelId={leadingCamel?.id}
                  lastCamelId={lastCamel?.id}
                  movingCamelId={lastDiceRoll?.camelId}
                />
              }
            >
              <RaceBoard
                game={game}
                camelById={camelById}
                leadingCamelId={leadingCamel?.id}
                lastCamelId={lastCamel?.id}
                movingCamelId={lastDiceRoll?.camelId}
                pendingTrapEffect={pendingTrapEffect}
                validTrapSpaces={validTrapSpaces}
                onPickTrapSpace={(spaceIndex) => {
                  if (pendingTrapEffect !== null) {
                    onPlaceTrap(spaceIndex, pendingTrapEffect)
                    setPendingTrapEffect(null)
                  }
                }}
              />
              {pendingTrapEffect !== null && (
                <div className="pointer-events-none absolute inset-x-0 top-2 z-10 flex justify-center">
                  <p className="pointer-events-auto flex items-center gap-2 rounded-xl bg-stone-950/85 px-4 py-2 text-sm font-black text-amber-100 shadow-lg">
                    🌵 Nhấn vào một ô sáng trên sân để đặt bẫy {formatTrapEffect(pendingTrapEffect)}
                    <button
                      type="button"
                      className="rounded-lg bg-white/15 px-2 py-0.5 text-xs font-bold hover:bg-white/25"
                      onClick={() => setPendingTrapEffect(null)}
                    >
                      Hủy
                    </button>
                  </p>
                </div>
              )}
            </ErrorBoundary>
          </Panel>

          <div className="grid shrink-0 xl:grid-cols-[280px_1fr] xl:divide-x xl:divide-[var(--line)]">
            <Panel title="Tháp xúc xắc" icon="🎲">
              <DicePanel game={game} lastDiceRoll={lastDiceRoll} camelById={camelById} />
            </Panel>

            <Panel title="Khu cược chặng" icon="🎫" id="betting-market">
              <BettingMarket
                game={game}
                isAITurn={isAITurn}
                canLocalPlayerAct={canLocalPlayerAct}
                onTakeLegBet={onTakeLegBet}
              />
            </Panel>
          </div>
        </section>

        <ColumnResizer onResize={(dx) => setRightWidth((w) => clampWidth(w - dx))} />

        <aside className="fancy-scroll flex min-h-0 flex-col overflow-y-auto border-l border-[var(--line)] bg-[var(--panel)]">
          <Panel title="Bảng điểm" icon="💰">
            <Scoreboard
              players={playerRanking}
              currentPlayerId={currentPlayer.id}
              camelById={camelById}
              onlinePlayerIds={multiplayerRoomId ? onlinePlayerIds : null}
            />
          </Panel>

          {game.lastLegScoringSummary && (
            <Panel title={`Kết quả chặng ${game.lastLegScoringSummary.leg}`} icon="📋">
              <button
                className="btn-tonal w-full px-4 py-3 text-sm"
                style={{ background: 'var(--console)', color: 'var(--console-ink)', border: 'none' }}
                type="button"
                onClick={() => setShowLegSummary(true)}
              >
                📊 Mở tóm tắt
              </button>
            </Panel>
          )}

          <Panel
            title="Nhật ký ván chơi"
            icon="📝"
            className="flex min-h-0 flex-1 flex-col"
            bodyClass="flex min-h-0 flex-1 flex-col"
          >
            <LogFilters activeFilter={logFilter} onChange={setLogFilter} />
            <div className="fancy-scroll min-h-40 flex-1 overflow-y-auto pr-1">
              <div className="grid gap-1.5">
                {newestLogEntries.map((entry, index) => (
                  <p
                    key={entry.id}
                    className={`rounded-lg border-l-[3px] px-2.5 py-1.5 text-[0.8rem] font-semibold transition-colors ${
                      index === 0
                        ? 'border-[var(--honey)] bg-[var(--note)] text-[var(--ink)]'
                        : 'border-[var(--line)] bg-[var(--panel-2)] text-[var(--ink-soft)]'
                    }`}
                  >
                    <span className="mono mb-0.5 flex items-center gap-1.5 text-[0.6rem] font-bold uppercase tracking-[0.1em] opacity-70">
                      <span>{getLogCategoryIcon(entry.category)}</span>
                      lượt {entry.turn + 1} · {formatLogTime(entry.timestamp)}
                    </span>
                    {entry.text}
                  </p>
                ))}
                {newestLogEntries.length === 0 && (
                  <p className="note-card px-2.5 py-2 text-sm font-semibold text-[var(--ink-soft)]">
                    Không có nhật ký nào cho bộ lọc này.
                  </p>
                )}
              </div>
            </div>
          </Panel>
        </aside>
      </div>

      <Modal
        title={finalBetModalType === 'winner' ? 'Cược thắng chung cuộc' : 'Cược về cuối chung cuộc'}
        eyebrow={currentPlayer.name}
        isOpen={finalBetModalType !== null}
        onClose={() => setFinalBetModalType(null)}
      >
        <div className="grid gap-4">
          <p className="rounded-xl bg-amber-100 p-3 text-sm font-semibold text-stone-700">
            Nhật ký chung chỉ ghi rằng bạn đã đặt một cược chung cuộc, không tiết lộ lạc đà đã chọn.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            {game.camels.filter(isRacingCamel).map((camel) => (
              <button
                key={camel.id}
                className="flex items-center justify-between rounded-2xl bg-white px-4 py-4 text-left font-black shadow-md transition hover:-translate-y-0.5 hover:bg-amber-50"
                type="button"
                onClick={() => {
                  if (finalBetModalType) {
                    onPlaceFinalBet(camel.id, finalBetModalType)
                    setFinalBetModalType(null)
                  }
                }}
              >
                <span>{camel.name}</span>
                <CamelToken camel={camel} size="small" />
              </button>
            ))}
          </div>
        </div>
      </Modal>

      <Modal
        title="Đặt bẫy sa mạc"
        eyebrow={currentPlayer.name}
        isOpen={showTrapModal}
        onClose={() => setShowTrapModal(false)}
      >
        <div className="grid gap-4">
          <p className="rounded-xl bg-amber-100 p-3 text-sm font-semibold text-stone-700">
            Lạc đà dừng trên ô có bẫy sẽ tiến thêm (+1) hoặc lùi lại (-1), và chủ bẫy nhận 1 xu.
            Mỗi người chỉ có một bẫy: đặt lần nữa sẽ di chuyển bẫy cũ. Bẫy chỉ mất khi chủ bẫy đặt bẫy mới.
          </p>
          <div className="flex gap-2">
            {([1, -1] as const).map((effect) => (
              <button
                key={effect}
                type="button"
                className={`flex-1 rounded-xl px-4 py-3 font-black capitalize transition ${
                  trapEffect === effect ? 'bg-stone-950 text-amber-100' : 'bg-white shadow-md hover:bg-amber-50'
                }`}
                onClick={() => setTrapEffect(effect)}
                aria-pressed={trapEffect === effect}
              >
                {formatTrapEffect(effect)}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="btn-tonal rounded-xl px-4 py-3 text-sm font-black text-white"
            style={{ background: 'var(--leaf)', border: 'none' }}
            disabled={validTrapSpaces.length === 0}
            onClick={() => {
              setPendingTrapEffect(trapEffect)
              setShowTrapModal(false)
            }}
          >
            🏜️ Chọn ô trực tiếp trên sân 3D
          </button>
          <div>
            <p className="mb-2 text-xs font-black uppercase tracking-[0.16em] text-stone-700">
              Hoặc chọn ô theo số
            </p>
            <div className="grid grid-cols-6 gap-2">
              {validTrapSpaces.map((spaceIndex) => (
                <button
                  key={spaceIndex}
                  type="button"
                  className="rounded-xl bg-white px-2 py-3 text-center font-black shadow-md transition hover:-translate-y-0.5 hover:bg-amber-50"
                  onClick={() => {
                    onPlaceTrap(spaceIndex, trapEffect)
                    setShowTrapModal(false)
                  }}
                >
                  {spaceIndex}
                </button>
              ))}
              {validTrapSpaces.length === 0 && (
                <p className="col-span-6 rounded-xl bg-[#f4ead6] p-3 text-sm font-semibold">
                  Không còn ô hợp lệ để đặt bẫy.
                </p>
              )}
            </div>
          </div>
        </div>
      </Modal>

      <Modal
        title={`Tính điểm chặng ${game.lastLegScoringSummary?.leg ?? ''}`}
        eyebrow="Kết quả chặng"
        isOpen={showLegSummary && Boolean(game.lastLegScoringSummary)}
        onClose={() => setShowLegSummary(false)}
      >
        {game.lastLegScoringSummary && (
          <LegSummary summary={game.lastLegScoringSummary} camelById={camelById} />
        )}
      </Modal>

      <Modal
        title="Tính điểm chung cuộc"
        eyebrow="Cuộc đua đã kết thúc"
        isOpen={showFinalSummary && Boolean(game.finalScoringSummary)}
        onClose={() => setShowFinalSummary(false)}
      >
        {game.finalScoringSummary && (
          <FinalSummary game={game} camelById={camelById} />
        )}
      </Modal>

      <Modal
        title="Cách chơi"
        eyebrow="Hướng dẫn nhanh"
        isOpen={showHowToPlay}
        onClose={() => setShowHowToPlay(false)}
      >
        <HowToPlayGuide />
      </Modal>
    </main>
  )
}

function RulesSummaryCard() {
  const rules = [
    ['🎯 Lượt chơi', 'Tung xúc xắc, lấy vé cược chặng hoặc đặt cược thắng/về cuối chung cuộc.'],
    ['🐪 Chồng lạc đà', 'Lạc đà phía dưới kéo theo mọi lạc đà phía trên khi di chuyển.'],
    ['🫏 Hai chú lừa', 'Lừa đi ngược chiều, có thể kéo chồng phía trên lùi xa đích và không được xếp hạng.'],
    ['💰 Tính điểm', 'Cược chặng tính sau mọi xúc xắc. Cược chung cuộc tính khi cán đích.'],
  ]
  return (
    <div className="grid gap-1.5 text-xs font-semibold text-[var(--ink-soft)]">
      {rules.map(([title, body]) => (
        <div key={title} className="note-card px-2.5 py-1.5">
          <p className="font-extrabold text-[var(--ink)]">{title}</p>
          <p className="leading-snug">{body}</p>
        </div>
      ))}
    </div>
  )
}

const CAMEL_STACK_HEIGHT = 1.05
const CAMEL_3D_COLORS: Record<string, number> = {
  red: 0xef4444,
  blue: 0x3b82f6,
  green: 0x22c55e,
  yellow: 0xfacc15,
  purple: 0xa855f7,
  'donkey-black': 0x292524,
  'donkey-white': 0xf5f5f4,
}

function makeTextSprite(text: string, color = '#3f2a14'): THREE.Sprite {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const ctx = canvas.getContext('2d')!
  ctx.font = '900 72px sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = color
  ctx.fillText(text, 64, 64)
  const texture = new THREE.CanvasTexture(canvas)
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, depthWrite: false }))
  sprite.scale.set(1.4, 1.4, 1)
  return sprite
}

function buildCamel3D(camel: Camel): THREE.Group {
  const group = new THREE.Group()
  const color = CAMEL_3D_COLORS[camel.id] ?? 0xc2842f
  const material = new THREE.MeshStandardMaterial({ color, roughness: 0.6 })

  const addBox = (w: number, h: number, d: number, x: number, y: number, z: number) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material)
    mesh.position.set(x, y, z)
    mesh.castShadow = true
    group.add(mesh)
    return mesh
  }

  const body = addBox(1.2, 0.55, 0.55, 0, 0.65, 0) // body
  if (camel.kind === 'donkey') {
    addBox(0.12, 0.45, 0.12, 0.62, 1.35, -0.12) // ears
    addBox(0.12, 0.45, 0.12, 0.62, 1.35, 0.12)
  } else {
    addBox(0.5, 0.35, 0.45, -0.05, 1.05, 0) // hump
  }
  addBox(0.25, 0.6, 0.25, 0.5, 1.05, 0) // neck
  const head = addBox(0.42, 0.26, 0.3, 0.62, 1.35, 0) // head
  const legs: THREE.Mesh[] = []
  for (const [lx, lz] of [[-0.42, -0.18], [-0.42, 0.18], [0.42, -0.18], [0.42, 0.18]]) {
    // Pivot at the hip so the leg swings instead of spinning around its center
    const legGeometry = new THREE.BoxGeometry(0.16, 0.45, 0.16)
    legGeometry.translate(0, -0.225, 0)
    const leg = new THREE.Mesh(legGeometry, material)
    leg.position.set(lx, 0.445, lz)
    leg.castShadow = true
    group.add(leg)
    legs.push(leg)
  }
  group.userData.baseScale = 1
  group.userData.body = body
  group.userData.head = head
  group.userData.legs = legs
  group.userData.gaitPhase = Math.random() * Math.PI * 2
  group.userData.hoverScale = 1
  return group
}

const BOARD_HEIGHT_STORAGE_KEY = 'desert-camel-board-height'

function RaceBoard({
  game,
  camelById,
  leadingCamelId,
  lastCamelId,
  movingCamelId,
  pendingTrapEffect = null,
  validTrapSpaces = [],
  onPickTrapSpace,
}: {
  game: GameState
  camelById: Map<Camel['id'], Camel>
  leadingCamelId?: Camel['id']
  lastCamelId?: Camel['id']
  movingCamelId?: Camel['id']
  pendingTrapEffect?: BoardTrap['effect'] | null
  validTrapSpaces?: number[]
  onPickTrapSpace?: (spaceIndex: number) => void
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [boardHeight, setBoardHeight] = useState<number | null>(() => {
    const saved = Number(localStorage.getItem(BOARD_HEIGHT_STORAGE_KEY))
    return Number.isFinite(saved) && saved >= 280 && saved <= 900 ? saved : null
  })
  const applyStateRef = useRef<((g: GameState) => void) | null>(null)
  const dropDieRef = useRef<((value: number, accent: string) => void) | null>(null)
  // Game state held back until the dropped die lands, so camels move after it
  const deferredStateRef = useRef<GameState | null>(null)
  const gameRef = useRef(game)
  // Imperative scene reads trap-picking state through this ref every frame
  const trapPickRef = useRef<{ active: boolean; valid: Set<number>; onPick?: (i: number) => void }>({
    active: false,
    valid: new Set(),
  })
  useLayoutEffect(() => {
    trapPickRef.current = {
      active: pendingTrapEffect !== null,
      valid: new Set(validTrapSpaces),
      onPick: onPickTrapSpace,
    }
  }, [pendingTrapEffect, validTrapSpaces, onPickTrapSpace])

  useEffect(() => {
    const container = containerRef.current
    if (!container) {
      return
    }

    // Sync the ref before building: this effect runs before the gameRef-update
    // effect below, so a remote map/track change would otherwise rebuild the
    // scene from the previous game's layout.
    gameRef.current = game

    const spaceCount = gameRef.current.board.length
    const finishLine = gameRef.current.finishLine
    const layout = buildBoardLayout(gameRef.current.mapId, spaceCount)

    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0xfde7b8)
    scene.fog = new THREE.Fog(0xfde7b8, 40, 80)

    const camera = new THREE.PerspectiveCamera(50, container.clientWidth / Math.max(container.clientHeight, 1), 0.1, 200)
    camera.position.set(...layout.cameraPosition)

    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(container.clientWidth, container.clientHeight)
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.15
    container.appendChild(renderer.domElement)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.maxPolarAngle = Math.PI / 2.15
    controls.minDistance = 6
    controls.maxDistance = 45
    controls.target.set(layout.center.x, 0, layout.center.z)

    // ACES tone mapping compresses highlights, so lights run a bit hotter
    scene.add(new THREE.AmbientLight(0xfff4d7, 1.0))
    const sun = new THREE.DirectionalLight(0xfff2dd, 2.0)
    sun.position.set(18, 26, 12)
    sun.castShadow = true
    sun.shadow.mapSize.set(2048, 2048)
    sun.shadow.camera.left = -25
    sun.shadow.camera.right = 25
    sun.shadow.camera.top = 25
    sun.shadow.camera.bottom = -25
    scene.add(sun)

    // Sand ground
    const ground = new THREE.Mesh(
      layout.groundGeometry,
      new THREE.MeshStandardMaterial({ color: layout.groundColor, roughness: 1, side: THREE.DoubleSide }),
    )
    ground.receiveShadow = true
    scene.add(ground)

    // Track base ribbon following the map's path
    const track = new THREE.Mesh(
      layout.trackGeometry,
      new THREE.MeshStandardMaterial({ color: layout.trackColor, roughness: 0.95, side: THREE.DoubleSide }),
    )
    track.position.y = 0.02
    track.receiveShadow = true
    scene.add(track)

    // Track space tiles + number labels
    const tiles: THREE.Mesh[] = []
    const trapMarkers: Array<{
      group: THREE.Group
      disc: THREE.Mesh
      plus: THREE.Sprite
      minus: THREE.Sprite
    }> = []
    for (let i = 0; i < spaceCount; i += 1) {
      const { x, y, z, yaw, nx, nz } = layout.spaces[i]
      const isFinish = i === finishLine
      const isCrest = isCrestSpace(gameRef.current.mapId, i, finishLine)
      const tileMaterial = new THREE.MeshStandardMaterial({
        color: isFinish ? 0x16a34a : isCrest ? 0xdf9f55 : i % 2 === 0 ? 0xf3d9a4 : 0xeac484,
        roughness: 0.85,
      })
      const tile = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.18, 2.4), tileMaterial)
      tile.position.set(x, y + 0.09, z)
      tile.rotation.y = yaw
      tile.receiveShadow = true
      tile.userData.baseColor = tileMaterial.color.getHex()
      tiles.push(tile)
      scene.add(tile)

      const label = makeTextSprite(String(i), isFinish ? '#14532d' : isCrest ? '#92400e' : '#3f2a14')
      label.position.set(x + nx * 1.8, y + 0.7, z + nz * 1.8)
      scene.add(label)
      if (i === 0 || isFinish) {
        const flag = makeTextSprite(i === 0 ? '🏁' : '🏆')
        flag.position.set(x + nx * 1.8, y + 1.7, z + nz * 1.8)
        scene.add(flag)
      }

      // Hidden trap marker, toggled from game state
      const markerGroup = new THREE.Group()
      markerGroup.position.set(x, y + 0.18, z)
      markerGroup.visible = false
      const disc = new THREE.Mesh(
        new THREE.CylinderGeometry(0.8, 0.8, 0.12, 24),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }),
      )
      disc.castShadow = true
      markerGroup.add(disc)
      const plus = makeTextSprite('+1', '#14532d')
      plus.position.y = 0.9
      markerGroup.add(plus)
      const minus = makeTextSprite('-1', '#7f1d1d')
      minus.position.y = 0.9
      markerGroup.add(minus)
      scene.add(markerGroup)
      trapMarkers.push({ group: markerGroup, disc, plus, minus })
    }

    // Center pyramid
    const pyramid = new THREE.Mesh(
      new THREE.ConeGeometry(3.4, 4.2, 4),
      new THREE.MeshStandardMaterial({ color: 0xd6a24e, roughness: 0.7, flatShading: true }),
    )
    pyramid.position.set(layout.pyramid.x, 2.1, layout.pyramid.z)
    pyramid.rotation.y = Math.PI / 4
    pyramid.castShadow = true
    scene.add(pyramid)

    // Die that drops from the sky onto the pyramid after each roll
    const DIE_HALF = 0.7
    const PYR_HEIGHT = 4.2
    const PYR_RADIUS = 3.4
    let dieMaterials: THREE.MeshStandardMaterial[] = []
    const dropDie = new THREE.Mesh(new THREE.BoxGeometry(DIE_HALF * 2, DIE_HALF * 2, DIE_HALF * 2))
    dropDie.castShadow = true
    dropDie.visible = false
    scene.add(dropDie)
    const dieVel = new THREE.Vector3()
    const dieSpin = new THREE.Vector3()
    let dieValue = 1
    let dieState: 'idle' | 'falling' | 'settled' = 'idle'

    dropDieRef.current = (value: number, accent: string) => {
      dieValue = value
      for (const material of dieMaterials) {
        material.map?.dispose()
        material.dispose()
      }
      dieMaterials = FACE_VALUES.map(
        (v) => new THREE.MeshStandardMaterial({ map: makeFaceTexture(v, accent), roughness: 0.55 }),
      )
      dropDie.material = dieMaterials
      dropDie.position.set(
        layout.pyramid.x + (Math.random() - 0.5) * 1.2,
        16,
        layout.pyramid.z + (Math.random() - 0.5) * 1.2,
      )
      dropDie.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3)
      dieVel.set((Math.random() - 0.5) * 1.5, 0, (Math.random() - 0.5) * 1.5)
      dieSpin.set(Math.random() * 6 + 3, Math.random() * 6 + 3, Math.random() * 4)
      dropDie.visible = true
      dieState = 'falling'
    }

    // Map-specific scenery (oasis pools, palms, mesas, dunes…)
    layout.decorate(scene)

    // Pooled dust particles — spawned on camel hops/landings and die impacts.
    // Dead particles fade toward the sky color, then park far below the board.
    const PARTICLE_COUNT = 240
    const particleGeometry = new THREE.BufferGeometry()
    const particlePositions = new Float32Array(PARTICLE_COUNT * 3)
    particlePositions.fill(-999)
    const particleColors = new Float32Array(PARTICLE_COUNT * 3)
    particleGeometry.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3))
    particleGeometry.setAttribute('color', new THREE.BufferAttribute(particleColors, 3))
    const particlePoints = new THREE.Points(
      particleGeometry,
      new THREE.PointsMaterial({ size: 0.3, vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false }),
    )
    particlePoints.frustumCulled = false
    scene.add(particlePoints)
    const fadeColor = new THREE.Color(0xfde7b8)
    const particles = Array.from({ length: PARTICLE_COUNT }, () => ({
      vel: new THREE.Vector3(),
      color: new THREE.Color(),
      life: 0,
      maxLife: 1,
    }))
    let particleCursor = 0
    const spawnDust = (x: number, y: number, z: number, count: number, colorHex = 0xdebd7e, spread = 1) => {
      for (let n = 0; n < count; n += 1) {
        const i = particleCursor
        particleCursor = (particleCursor + 1) % PARTICLE_COUNT
        const p = particles[i]
        p.life = p.maxLife = 0.45 + Math.random() * 0.4
        p.color.setHex(colorHex)
        p.vel.set((Math.random() - 0.5) * 2.4 * spread, 1.2 + Math.random() * 1.8, (Math.random() - 0.5) * 2.4 * spread)
        particlePositions[i * 3] = x + (Math.random() - 0.5) * 0.5
        particlePositions[i * 3 + 1] = y + Math.random() * 0.2
        particlePositions[i * 3 + 2] = z + (Math.random() - 0.5) * 0.5
      }
    }

    // Camel meshes — one persistent group per camel, lerped toward targets
    const camelGroups = new Map<Camel['id'], THREE.Group>()
    for (const camel of gameRef.current.camels) {
      const group = buildCamel3D(camel)
      group.userData.target = new THREE.Vector3(0, 0, 0)
      // Logical position; group.position adds the hop arc offset on top each frame
      group.userData.pos = new THREE.Vector3(0, 0, 0)
      group.userData.targetRotY = 0
      camelGroups.set(camel.id, group)
      scene.add(group)
    }

    // Floating 3D markers for the leading and last camel
    const crownSprite = makeTextSprite('👑')
    crownSprite.visible = false
    scene.add(crownSprite)
    const lastSprite = makeTextSprite('🐌')
    lastSprite.visible = false
    scene.add(lastSprite)

    applyStateRef.current = (state: GameState) => {
      const count = state.board.length
      const leading = getLeadingCamel(state)
      const last = getLastCamel(state)
      crownSprite.visible = false
      lastSprite.visible = false
      for (const space of state.board) {
        const transform = layout.spaces[space.index]
        if (!transform) {
          continue
        }
        const { x, y, z, yaw, nx, nz } = transform
        const marker = trapMarkers[space.index]
        if (marker) {
          marker.group.visible = Boolean(space.trap)
          if (space.trap) {
            ;(marker.disc.material as THREE.MeshStandardMaterial).color.setHex(
              space.trap.effect === 1 ? 0x4ade80 : 0xf87171,
            )
            marker.plus.visible = space.trap.effect === 1
            marker.minus.visible = space.trap.effect === -1
          }
        }
        // On the start spaces, line camels up side by side across the track
        // instead of stacking — no camel has climbed onto another yet there.
        const isStartSpace = space.index === 0 || space.index === count - 1
        space.camels.forEach((camelId, stackIndex) => {
          const group = camelGroups.get(camelId)
          if (group) {
            let cx = x
            let cz = z
            let cy = y + 0.09 + stackIndex * CAMEL_STACK_HEIGHT
            if (isStartSpace && space.camels.length > 1) {
              const lateralOffset = (stackIndex - (space.camels.length - 1) / 2) * 0.95
              cx = x + nx * lateralOffset
              cz = z + nz * lateralOffset
              cy = y + 0.09
            }
            group.userData.target.set(cx, cy, cz)
            // Donkeys race the opposite direction, so they face backwards
            const isDonkey = camelId === 'donkey-black' || camelId === 'donkey-white'
            group.userData.targetRotY = yaw + (isDonkey ? Math.PI : 0)
            if (leading && camelId === leading.id) {
              crownSprite.visible = true
              crownSprite.position.set(cx, cy + CAMEL_STACK_HEIGHT + 0.9, cz)
            }
            if (last && camelId === last.id) {
              lastSprite.visible = true
              lastSprite.position.set(cx, cy + CAMEL_STACK_HEIGHT + 0.9, cz)
            }
          }
        })
      }
    }
    applyStateRef.current(gameRef.current)
    // Snap to initial positions so camels don't fly in from origin on mount
    for (const group of camelGroups.values()) {
      group.userData.pos.copy(group.userData.target)
      group.position.copy(group.userData.target)
      group.rotation.y = group.userData.targetRotY
    }

    // Hover highlighting
    const raycaster = new THREE.Raycaster()
    const pointer = new THREE.Vector2()
    let hoveredTile: THREE.Mesh | null = null
    let hoveredCamel: THREE.Group | null = null

    const onPointerMove = (event: PointerEvent) => {
      const bounds = renderer.domElement.getBoundingClientRect()
      pointer.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1
      pointer.y = -((event.clientY - bounds.top) / bounds.height) * 2 + 1
    }
    renderer.domElement.addEventListener('pointermove', onPointerMove)

    const onClick = (event: MouseEvent) => {
      const pick = trapPickRef.current
      if (!pick.active || !pick.onPick) {
        return
      }
      const bounds = renderer.domElement.getBoundingClientRect()
      pointer.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1
      pointer.y = -((event.clientY - bounds.top) / bounds.height) * 2 + 1
      raycaster.setFromCamera(pointer, camera)
      const hits = raycaster.intersectObjects(tiles, false)
      if (hits.length > 0) {
        const index = tiles.indexOf(hits[0].object as THREE.Mesh)
        if (pick.valid.has(index)) {
          pick.onPick(index)
        }
      }
    }
    renderer.domElement.addEventListener('click', onClick)

    let frameId = 0
    let pulse = 0
    let lastTime = performance.now()
    const animate = () => {
      frameId = requestAnimationFrame(animate)
      controls.update()
      pulse += 0.06
      const now = performance.now()
      const dt = Math.min((now - lastTime) / 1000, 0.04)
      lastTime = now

      if (dieState === 'falling') {
        dieVel.y -= 22 * dt
        dropDie.position.addScaledVector(dieVel, dt)
        dropDie.rotation.x += dieSpin.x * dt
        dropDie.rotation.y += dieSpin.y * dt
        dropDie.rotation.z += dieSpin.z * dt

        // Bounce off the pyramid's sloped face, kicked away from the apex
        const radial = Math.hypot(dropDie.position.x - layout.pyramid.x, dropDie.position.z - layout.pyramid.z)
        if (radial < PYR_RADIUS) {
          const surfaceY = PYR_HEIGHT * (1 - radial / PYR_RADIUS)
          if (dropDie.position.y - DIE_HALF < surfaceY && dieVel.y < 0) {
            dropDie.position.y = surfaceY + DIE_HALF
            const away = radial > 0.1
              ? new THREE.Vector3(dropDie.position.x - layout.pyramid.x, 0, dropDie.position.z - layout.pyramid.z).normalize()
              : new THREE.Vector3(Math.random() - 0.5, 0, Math.random() + 0.4).normalize()
            dieVel.y = Math.abs(dieVel.y) * 0.4
            dieVel.addScaledVector(away, 3 + Math.random() * 1.5)
            dieSpin.set(Math.random() * 10 + 4, Math.random() * 10 + 4, Math.random() * 6)
            spawnDust(dropDie.position.x, surfaceY + 0.2, dropDie.position.z, 6, 0xd6a24e, 0.8)
          }
        }

        // Land on the sand inside the track ring
        if (dropDie.position.y < DIE_HALF) {
          dropDie.position.y = DIE_HALF
          dieVel.y = Math.abs(dieVel.y) * 0.35
          dieVel.x *= 0.7
          dieVel.z *= 0.7
          dieSpin.multiplyScalar(0.55)
          spawnDust(dropDie.position.x, 0.15, dropDie.position.z, 5)
          if (dieVel.length() < 0.9) {
            dieState = 'settled'
            spawnDust(dropDie.position.x, 0.15, dropDie.position.z, 10, 0xf2c14e, 1.2)
            // Die has landed — now let the camels move
            const deferred = deferredStateRef.current
            if (deferred) {
              deferredStateRef.current = null
              applyStateRef.current?.(deferred)
            }
          }
        }
        // Keep the die from rolling onto the track
        const dieOffsetX = dropDie.position.x - layout.pyramid.x
        const dieOffsetZ = dropDie.position.z - layout.pyramid.z
        const r = Math.hypot(dieOffsetX, dieOffsetZ)
        if (r > layout.dieRadius) {
          dropDie.position.x = layout.pyramid.x + dieOffsetX * (layout.dieRadius / r)
          dropDie.position.z = layout.pyramid.z + dieOffsetZ * (layout.dieRadius / r)
          dieVel.x *= -0.4
          dieVel.z *= -0.4
        }
      } else if (dieState === 'settled') {
        const up = new THREE.Vector3(0, 1, 0)
        const normal = dieValue === 1
          ? new THREE.Vector3(1, 0, 0)
          : dieValue === 2
            ? new THREE.Vector3(0, 1, 0)
            : new THREE.Vector3(0, 0, 1)
        dropDie.quaternion.slerp(new THREE.Quaternion().setFromUnitVectors(normal, up), 0.12)
      }

      // Pulse valid tiles gold while the player is picking a trap spot
      const pick = trapPickRef.current
      tiles.forEach((tile, index) => {
        const material = tile.material as THREE.MeshStandardMaterial
        if (pick.active && pick.valid.has(index)) {
          material.emissive.setHex(0xc9852a)
          material.emissiveIntensity = 0.35 + Math.sin(pulse) * 0.25
        } else if (material.emissiveIntensity !== 0) {
          material.emissive.setHex(0x000000)
          material.emissiveIntensity = 0
        }
      })

      for (const group of camelGroups.values()) {
        const ud = group.userData
        const prevX = ud.pos.x
        const prevZ = ud.pos.z
        ud.pos.lerp(ud.target, 0.08)
        let delta = ud.targetRotY - group.rotation.y
        delta = Math.atan2(Math.sin(delta), Math.cos(delta))
        group.rotation.y += delta * 0.08

        const speed = Math.hypot(ud.pos.x - prevX, ud.pos.z - prevZ) / Math.max(dt, 0.001)
        const moving = speed > 0.4
        ud.gaitPhase += dt * (moving ? 13 : 1.6)

        // Legs swing in diagonal pairs while moving, hang still otherwise
        const swing = moving ? Math.min(speed / 4, 1) * 0.55 : 0
        ;(ud.legs as THREE.Mesh[]).forEach((leg, i) => {
          const pair = (i === 0 || i === 3) ? 0 : Math.PI
          leg.rotation.x += (Math.sin(ud.gaitPhase + pair) * swing - leg.rotation.x) * 0.3
        })

        // Hop arc + squash-and-stretch while traveling; gentle idle breathing otherwise
        const hopNorm = moving ? Math.abs(Math.sin(ud.gaitPhase * 0.5)) : 0
        const hop = hopNorm * 0.32 * Math.min(speed / 3, 1)
        group.position.set(ud.pos.x, ud.pos.y + hop, ud.pos.z)
        const squash = moving ? (1 - hopNorm) * 0.35 : 0
        const hover = ud.hoverScale as number
        group.scale.set(hover * (1 + squash * 0.12), hover * (1 - squash * 0.18), hover * (1 + squash * 0.12))
        const bodyMesh = ud.body as THREE.Mesh
        const headMesh = ud.head as THREE.Mesh
        bodyMesh.position.y = 0.65 + (moving ? 0 : Math.sin(ud.gaitPhase) * 0.02)
        headMesh.position.y = 1.35 + (moving ? Math.sin(ud.gaitPhase) * 0.05 : Math.sin(ud.gaitPhase * 1.3) * 0.03)

        // Kick up sand when a hop touches down (only for camels on the ground)
        const airborne = hopNorm > 0.45
        if (ud.wasAirborne && !airborne && ud.pos.y < 0.5) {
          spawnDust(ud.pos.x, 0.1, ud.pos.z, 4)
        }
        if (ud.wasMoving && !moving && ud.pos.y < 0.5) {
          spawnDust(ud.pos.x, 0.1, ud.pos.z, 8, 0xdebd7e, 1.3)
        }
        ud.wasAirborne = airborne
        ud.wasMoving = moving
      }

      // Advance dust particles: gravity, drift, fade toward the sky color
      let particlesDirty = false
      for (let i = 0; i < PARTICLE_COUNT; i += 1) {
        const p = particles[i]
        if (p.life <= 0) {
          continue
        }
        particlesDirty = true
        p.life -= dt
        if (p.life <= 0) {
          particlePositions[i * 3 + 1] = -999
          continue
        }
        p.vel.y -= 4.5 * dt
        particlePositions[i * 3] += p.vel.x * dt
        particlePositions[i * 3 + 1] = Math.max(0.05, particlePositions[i * 3 + 1] + p.vel.y * dt)
        particlePositions[i * 3 + 2] += p.vel.z * dt
        const faded = p.color.clone().lerp(fadeColor, 1 - p.life / p.maxLife)
        particleColors[i * 3] = faded.r
        particleColors[i * 3 + 1] = faded.g
        particleColors[i * 3 + 2] = faded.b
      }
      if (particlesDirty) {
        particleGeometry.attributes.position.needsUpdate = true
        particleGeometry.attributes.color.needsUpdate = true
      }

      raycaster.setFromCamera(pointer, camera)
      const camelHits = raycaster.intersectObjects([...camelGroups.values()], true)
      const nextCamel = camelHits.length > 0
        ? ([...camelGroups.values()].find((g) => camelHits[0].object.parent === g) ?? null)
        : null
      if (hoveredCamel !== nextCamel) {
        if (hoveredCamel) {
          hoveredCamel.userData.hoverScale = 1
        }
        hoveredCamel = nextCamel
        if (hoveredCamel) {
          hoveredCamel.userData.hoverScale = 1.12
        }
      }

      const tileHits = raycaster.intersectObjects(tiles, false)
      const nextTile = tileHits.length > 0 ? (tileHits[0].object as THREE.Mesh) : null
      if (hoveredTile !== nextTile) {
        if (hoveredTile) {
          ;(hoveredTile.material as THREE.MeshStandardMaterial).color.setHex(hoveredTile.userData.baseColor)
        }
        hoveredTile = nextTile
        if (hoveredTile) {
          ;(hoveredTile.material as THREE.MeshStandardMaterial).color.setHex(0xffe08a)
        }
      }

      renderer.render(scene, camera)
    }
    animate()

    const handleResize = () => {
      const width = container.clientWidth
      const height = container.clientHeight
      if (width === 0 || height === 0) {
        return
      }
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      renderer.setSize(width, height)
    }
    const resizeObserver = new ResizeObserver(handleResize)
    resizeObserver.observe(container)

    return () => {
      cancelAnimationFrame(frameId)
      resizeObserver.disconnect()
      renderer.domElement.removeEventListener('pointermove', onPointerMove)
      renderer.domElement.removeEventListener('click', onClick)
      controls.dispose()
      applyStateRef.current = null
      dropDieRef.current = null
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.Sprite || object instanceof THREE.Points) {
          object.geometry?.dispose()
          const materials = Array.isArray(object.material) ? object.material : [object.material]
          for (const material of materials) {
            if (material instanceof THREE.SpriteMaterial) {
              material.map?.dispose()
            }
            material.dispose()
          }
        }
      })
      renderer.dispose()
      container.removeChild(renderer.domElement)
    }
    // Rebuild the whole scene if a new game uses a different track length or map
  }, [game.board.length, game.mapId])

  const prevRolledCountRef = useRef(game.rolledDiceThisLeg.length)
  useEffect(() => {
    gameRef.current = game
    const prevCount = prevRolledCountRef.current
    const count = game.rolledDiceThisLeg.length
    prevRolledCountRef.current = count

    const lastRoll = game.rolledDiceThisLeg[count - 1]
    if (count > prevCount && lastRoll && dropDieRef.current) {
      // New roll: drop the die from the sky first; camels move once it lands
      deferredStateRef.current = game
      const color = CAMEL_3D_COLORS[lastRoll.camelId] ?? 0xc9852a
      dropDieRef.current(lastRoll.value, `#${color.toString(16).padStart(6, '0')}`)
    } else {
      deferredStateRef.current = null
      applyStateRef.current?.(game)
    }
  }, [game])

  function startBoardResize(event: React.PointerEvent<HTMLDivElement>) {
    event.preventDefault()
    const startY = event.clientY
    const startHeight = containerRef.current?.clientHeight ?? 460

    function onMove(moveEvent: PointerEvent) {
      const next = Math.min(900, Math.max(280, startHeight + (moveEvent.clientY - startY)))
      setBoardHeight(next)
    }

    function onUp() {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      setBoardHeight((height) => {
        if (height !== null) {
          localStorage.setItem(BOARD_HEIGHT_STORAGE_KEY, String(height))
        }
        return height
      })
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
  }

  return (
    <div className="flex min-h-0 w-full flex-1 flex-col">
      <div
        ref={containerRef}
        className={
          boardHeight === null
            ? 'min-h-[320px] w-full flex-1 overflow-hidden'
            : 'w-full shrink-0 overflow-hidden'
        }
        style={boardHeight === null ? undefined : { height: boardHeight }}
        aria-label="Đường đua vòng tròn 3D"
        title={`Dẫn đầu: ${camelById.get(leadingCamelId ?? '' as Camel['id'])?.name ?? '—'} / Cuối: ${camelById.get(lastCamelId ?? '' as Camel['id'])?.name ?? '—'}${movingCamelId ? ` / Vừa đi: ${camelById.get(movingCamelId)?.name ?? ''}` : ''}`}
      />
      <div
        role="separator"
        aria-label="Kéo để thay đổi chiều cao sân 3D, nhấp đúp để tự lấp đầy"
        title="Kéo để thay đổi chiều cao sân 3D. Nhấp đúp để tự lấp đầy không gian."
        onPointerDown={startBoardResize}
        onDoubleClick={() => {
          localStorage.removeItem(BOARD_HEIGHT_STORAGE_KEY)
          setBoardHeight(null)
        }}
        className="group flex h-4 w-full shrink-0 cursor-ns-resize touch-none items-center justify-center"
      >
        <span className="h-1 w-16 rounded-full bg-white/20 transition group-hover:bg-white/45" />
      </div>
    </div>
  )
}

function BoardFallback({
  game,
  camelById,
  leadingCamelId,
  lastCamelId,
  movingCamelId,
}: {
  game: GameState
  camelById: Map<Camel['id'], Camel>
  leadingCamelId?: Camel['id']
  lastCamelId?: Camel['id']
  movingCamelId?: Camel['id']
}) {
  return (
    <div className="grid gap-3">
      <p className="rounded-xl bg-amber-100 px-3 py-2 text-xs font-bold text-orange-950">
        Không khởi tạo được sân đua 3D trên thiết bị này — đang hiển thị bản đồ 2D thay thế.
      </p>
      <div className="board-fallback">
        {game.board.map((space) => {
          const isFinish = space.index === game.finishLine
          return (
            <div
              key={space.index}
              className="board-fallback-space"
              title={`Ô ${space.index}${isFinish ? ' (đích)' : ''}`}
            >
              <span className="absolute left-1.5 top-1 text-xs font-black text-stone-600">
                {space.index}
              </span>
              {isFinish && <span className="absolute right-1 top-1 text-xs">🏁</span>}
              {space.trap && (
                <span
                  className={`absolute right-1 bottom-1 rounded px-1 text-[0.6rem] font-black ${
                    space.trap.effect === 1 ? 'bg-emerald-200 text-emerald-900' : 'bg-rose-200 text-rose-900'
                  }`}
                >
                  {space.trap.effect === 1 ? '+1' : '-1'}
                </span>
              )}
              {space.camels.map((camelId, stackIndex) => {
                const camel = camelById.get(camelId)
                if (!camel) {
                  return null
                }
                return (
                  <CamelToken
                    key={camelId}
                    camel={camel}
                    size="track"
                    stackIndex={stackIndex}
                    isLeader={camelId === leadingCamelId}
                    isLast={camelId === lastCamelId}
                    isMoving={camelId === movingCamelId}
                  />
                )
              })}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function DicePanel({
  game,
  lastDiceRoll,
  camelById,
}: {
  game: GameState
  lastDiceRoll: DiceRoll | null
  camelById: Map<Camel['id'], Camel>
}) {
  return (
    <div className="grid gap-2.5">
      <div
        key={lastDiceRoll ? `${lastDiceRoll.camelId}-${lastDiceRoll.value}-${game.rolledDiceThisLeg.length}` : 'waiting'}
        className="note-card px-3 py-2.5 text-center"
      >
        {lastDiceRoll ? (
          <div className="camel-hop flex items-center justify-center gap-2.5">
            <DiceChip camel={camelById.get(lastDiceRoll.camelId)} />
            <span className="mono rounded-lg border border-[var(--line)] bg-[var(--panel)] px-4 py-1.5 text-3xl font-bold text-[var(--ink)] shadow-inner">
              {lastDiceRoll.value}
            </span>
          </div>
        ) : (
          <p className="mono py-3 text-sm font-bold uppercase tracking-[0.12em] text-[var(--ink-faint)]">
            Đang chờ tung xúc xắc
          </p>
        )}
      </div>

      <DiceList title="Xúc xắc còn lại" dice={game.availableDice} camelById={camelById} />
      <div>
        <p className="mono mb-1.5 text-[0.62rem] font-bold uppercase tracking-[0.14em] text-[var(--ink-soft)]">
          Đã tung trong chặng này
        </p>
        <div className="flex flex-wrap gap-1.5">
          {game.rolledDiceThisLeg.length > 0 ? (
            game.rolledDiceThisLeg.map((roll, index) => (
              <span key={`${roll.camelId}-${index}`} className="mono note-card px-2 py-0.5 text-xs font-bold">
                {camelById.get(roll.camelId)?.name ?? roll.camelId} {roll.value}
              </span>
            ))
          ) : (
            <span className="note-card px-2.5 py-1 text-sm font-semibold">Chưa có</span>
          )}
        </div>
      </div>
    </div>
  )
}

function BettingMarket({
  game,
  isAITurn,
  canLocalPlayerAct,
  onTakeLegBet,
}: {
  game: GameState
  isAITurn: boolean
  canLocalPlayerAct: boolean
  onTakeLegBet: (camelId: RacingCamelId) => void
}) {
  const canBet = game.gamePhase === 'playing' && !isAITurn && canLocalPlayerAct

  return (
    <div className="grid gap-2">
      {game.camels.filter(isRacingCamel).map((camel) => {
        const tickets = game.legBetTickets
          .filter((ticket) => ticket.camelId === camel.id)
          .sort((left, right) => right.value - left.value)
        const availableTickets = tickets.filter((ticket) => ticket.takenByPlayerId === null)
        const takenCount = tickets.length - availableTickets.length
        const topTicket = availableTickets[0]
        const remainingTickets = availableTickets.slice(1)

        return (
          <article
            key={camel.id}
            className="note-card relative flex items-center gap-3 overflow-hidden py-2 pl-4 pr-2"
          >
            {/* camel color spine */}
            <span
              className={`absolute inset-y-0 left-0 w-1.5 ${camel.colorClass}`}
              aria-hidden="true"
            />

            <div className="flex min-w-0 flex-1 items-center gap-2">
              <span
                className={`h-3.5 w-3.5 shrink-0 rounded-full border border-black/10 ${camel.colorClass}`}
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-extrabold leading-tight">{camel.name}</p>
                <p className="mono text-[0.58rem] font-bold uppercase tracking-[0.1em] text-[var(--ink-faint)]">
                  {availableTickets.length > 0
                    ? `Còn ${availableTickets.length} vé`
                    : `${takenCount} vé đã lấy hết`}
                </p>
              </div>
            </div>

            {availableTickets.length > 0 ? (
              <div className="flex items-center gap-1">
                {/* upcoming tickets, deepest in the deck first, fading toward the primary one */}
                {remainingTickets
                  .slice()
                  .reverse()
                  .map((ticket, index, list) => (
                    <span
                      key={ticket.id}
                      className="mono hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-dashed border-[var(--line-strong)] bg-[var(--panel-2)] text-xs font-extrabold text-[var(--ink-faint)] sm:inline-flex"
                      style={{ opacity: 0.45 + (0.5 * (index + 1)) / list.length }}
                      title="Vé tiếp theo sau khi vé hiện tại được lấy"
                    >
                      +{ticket.value}
                    </span>
                  ))}
                <button
                  className={`mono ml-1 inline-flex h-11 shrink-0 items-center gap-1.5 rounded-lg border-2 px-3 text-base font-extrabold transition ${
                    canBet
                      ? 'border-[var(--leaf)] bg-[var(--leaf)] text-white shadow-sm hover:-translate-y-0.5 hover:shadow-md active:translate-y-0'
                      : 'cursor-not-allowed border-[var(--line)] bg-[var(--panel-2)] text-[var(--ink-faint)]'
                  }`}
                  type="button"
                  disabled={!canBet}
                  onClick={() => onTakeLegBet(camel.id)}
                  title={canBet ? 'Lấy vé này và kết thúc lượt.' : 'Không khả dụng lúc này.'}
                >
                  +{topTicket.value}
                  <span className="font-sans text-[0.6rem] font-bold uppercase tracking-[0.08em] opacity-80">
                    {canBet ? 'Lấy vé' : 'Chờ'}
                  </span>
                </button>
              </div>
            ) : (
              <span className="mono inline-flex h-11 shrink-0 items-center rounded-lg border border-dashed border-[var(--line-strong)] bg-[var(--panel-2)] px-3 text-[0.65rem] font-extrabold uppercase tracking-[0.1em] text-[var(--ink-faint)]">
                Hết vé
              </span>
            )}
          </article>
        )
      })}
    </div>
  )
}

function Scoreboard({
  players,
  currentPlayerId,
  camelById,
  onlinePlayerIds,
}: {
  players: GameState['players']
  currentPlayerId: string
  camelById: Map<Camel['id'], Camel>
  // null = not multiplayer, hide presence dots entirely
  onlinePlayerIds: Set<PlayerId> | null
}) {
  const medals = ['🥇', '🥈', '🥉']
  return (
    <div className="grid gap-1.5">
      {players.map((player, index) => (
        <article
          key={player.id}
          className={`rounded-lg px-2.5 py-2 transition-all duration-200 ${
            player.id === currentPlayerId
              ? 'console-card'
              : 'note-card hover:-translate-y-0.5'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="mono text-xs font-bold opacity-70">{index < 3 ? medals[index] : `#${index + 1}`}</span>
              <p className="text-sm font-extrabold">{player.name}</p>
              {player.isAI && <span className="mono text-[0.62rem] font-bold uppercase opacity-60">🤖</span>}
              {onlinePlayerIds && !player.isAI && <PresenceDot isOnline={onlinePlayerIds.has(player.id)} />}
            </div>
            <p className={`mono rounded-md px-2 py-0.5 text-xs font-extrabold ${
              player.id === currentPlayerId
                ? 'bg-[var(--leaf)] text-white'
                : 'bg-[var(--leaf)]/12 text-[var(--leaf-deep)]'
            }`}>
              💰 {player.coins}
            </p>
          </div>
          <div className="mono mt-1 grid gap-0.5 text-[0.72rem] font-semibold opacity-75">
            <p className="truncate">🎫 {formatLegBets(player.legBets, camelById)}</p>
            <p>🏆 {player.finalWinnerBets.length} · 💀 {player.finalLoserBets.length}</p>
          </div>
        </article>
      ))}
    </div>
  )
}

function CurrentPlayerCard({
  currentPlayer,
  game,
  camelById,
  isAITurn,
  multiplayerRoomId,
  localPlayerId,
  isLocalSpectator,
  onlinePlayerIds,
}: {
  currentPlayer: GameState['players'][number]
  game: GameState
  camelById: Map<Camel['id'], Camel>
  isAITurn: boolean
  multiplayerRoomId: string | null
  localPlayerId: PlayerId | null
  isLocalSpectator: boolean
  onlinePlayerIds: Set<PlayerId>
}) {
  const localPlayer = localPlayerId
    ? game.players.find((player) => player.id === localPlayerId)
    : null
  const humanPlayerCount = game.players.filter((player) => !player.isAI).length

  return (
    <div className="console-card rounded-none border-0 p-3">
      <div className="relative">
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-xl font-extrabold text-[var(--console-ink)]">{currentPlayer.name}</p>
          <p className="mono inline-flex items-center gap-1 rounded-md bg-[var(--leaf)] px-2 py-0.5 text-sm font-extrabold text-white">💰 {currentPlayer.coins}</p>
        </div>
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-sm">
          {currentPlayer.isAI && (
            <span className="mono rounded-md bg-white/10 px-2 py-0.5 text-[0.66rem] font-bold text-[var(--peach)]">🤖 máy</span>
          )}
          <span className="mono rounded-md bg-white/8 px-2 py-0.5 text-[0.66rem] font-semibold">🎲 còn {game.availableDice.length}</span>
          <span className="mono rounded-md bg-white/8 px-2 py-0.5 text-[0.66rem] font-semibold">✅ tung {game.rolledDiceThisLeg.length}</span>
        </div>
        {multiplayerRoomId && (
          <p className="mt-2 rounded-md bg-white/10 px-2.5 py-1.5 text-sm font-bold text-[#cbbfe0]">
            {isLocalSpectator
              ? '👀 Bạn đang xem với tư cách khán giả'
              : `Bạn đang điều khiển: ${localPlayer ? localPlayer.name : 'chưa chọn'}`}
          </p>
        )}
        {multiplayerRoomId && (
          <p className="mono mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md bg-white/8 px-2.5 py-1.5 text-[0.7rem] font-bold">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-400" aria-hidden="true" />
              {onlinePlayerIds.size}/{humanPlayerCount} người đang kết nối
            </span>
          </p>
        )}
        {isAITurn && (
          <p className="shimmer mt-2 rounded-md bg-white/10 px-2.5 py-1.5 text-sm font-bold text-[#cbbfe0]">
            🧠 Máy đang suy nghĩ...
          </p>
        )}
        <div className="mono mt-2 grid gap-0.5 border-t border-white/10 pt-2 text-[0.8rem] leading-relaxed">
          <p>🎫 {formatLegBets(currentPlayer.legBets, camelById)}</p>
          <p>🏆 {formatFinalBets(currentPlayer.finalWinnerBets, camelById)}</p>
          <p>💀 {formatFinalBets(currentPlayer.finalLoserBets, camelById)}</p>
        </div>
      </div>
    </div>
  )
}

function PresenceDot({ isOnline }: { isOnline: boolean }) {
  return (
    <span
      className={`inline-block h-2 w-2 shrink-0 rounded-full ${
        isOnline ? 'bg-emerald-500 shadow-[0_0_5px_rgba(16,185,129,0.8)]' : 'bg-gray-400/70'
      }`}
      role="img"
      aria-label={isOnline ? 'Đang trực tuyến' : 'Ngoại tuyến'}
      title={isOnline ? 'Đang trực tuyến' : 'Ngoại tuyến'}
    />
  )
}

function PlayerIdentityPicker({
  players,
  localPlayerId,
  currentPlayerId,
  onlinePlayerIds,
  isSpectator,
  onSelectLocalPlayer,
  onBecomeSpectator,
}: {
  players: GameState['players']
  localPlayerId: PlayerId | null
  currentPlayerId: PlayerId
  onlinePlayerIds: Set<PlayerId>
  isSpectator: boolean
  onSelectLocalPlayer: (playerId: PlayerId) => void
  onBecomeSpectator: () => void
}) {
  return (
    <div className="grid gap-2">
      <p className="text-xs font-semibold leading-5 text-[var(--ink-soft)]">
        Chọn tên của bạn trên thiết bị này. Chỉ đúng người đang tới lượt mới bấm được hành động.
      </p>
      <div className="grid gap-1.5">
        {players.map((player) => {
          const isSelected = !isSpectator && player.id === localPlayerId
          const isCurrent = player.id === currentPlayerId
          const isOnline = onlinePlayerIds.has(player.id)

          return (
            <button
              key={player.id}
              className={`flex items-center justify-between rounded-lg border px-3 py-2 text-left text-sm font-extrabold transition ${
                isSelected
                  ? 'border-[var(--leaf)] bg-[var(--leaf)] text-white shadow-sm'
                  : 'border-[var(--line)] bg-[var(--panel-2)] text-[var(--ink)] hover:border-[var(--line-strong)]'
              }`}
              type="button"
              onClick={() => onSelectLocalPlayer(player.id)}
              aria-pressed={isSelected}
            >
              <span className="flex min-w-0 items-center gap-2">
                {!player.isAI && <PresenceDot isOnline={isOnline} />}
                <span className="min-w-0 truncate">
                  {player.name}
                  {player.isAI ? ' (Máy)' : ''}
                </span>
              </span>
              <span className="ml-2 flex shrink-0 items-center gap-1">
                {!player.isAI && !isOnline && (
                  <span className={`mono rounded-md px-2 py-0.5 text-[0.62rem] ${isSelected ? 'bg-white/20' : 'bg-[var(--panel)] text-[var(--ink-faint)]'}`}>
                    Vắng mặt
                  </span>
                )}
                {isCurrent && (
                  <span className={`mono rounded-md px-2 py-0.5 text-[0.62rem] ${isSelected ? 'bg-white/20' : 'bg-[var(--note)]'}`}>
                    Tới lượt
                  </span>
                )}
              </span>
            </button>
          )
        })}
        <button
          className={`flex items-center justify-between rounded-lg border px-3 py-2 text-left text-sm font-extrabold transition ${
            isSpectator
              ? 'border-[var(--leaf)] bg-[var(--leaf)] text-white shadow-sm'
              : 'border-dashed border-[var(--line-strong)] bg-[var(--panel-2)] text-[var(--ink-soft)] hover:border-[var(--line-strong)] hover:text-[var(--ink)]'
          }`}
          type="button"
          onClick={onBecomeSpectator}
          aria-pressed={isSpectator}
        >
          <span>👀 Tôi chỉ xem</span>
          {isSpectator && (
            <span className="mono ml-2 shrink-0 rounded-md bg-white/20 px-2 py-0.5 text-[0.62rem]">Đang xem</span>
          )}
        </button>
      </div>
    </div>
  )
}

function LegSummary({
  summary,
  camelById,
}: {
  summary: NonNullable<GameState['lastLegScoringSummary']>
  camelById: Map<Camel['id'], Camel>
}) {
  return (
    <div className="grid gap-4 md:grid-cols-[260px_1fr]">
      <div className="rounded-2xl bg-white p-4 shadow-sm">
        <p className="mb-3 font-black">Xếp hạng lạc đà</p>
        <ol className="grid gap-2">
          {summary.ranking.map((camelId, index) => (
            <li key={camelId} className="flex items-center justify-between">
              <span>
                {index + 1}. {camelById.get(camelId)?.name ?? camelId}
              </span>
              <span className={`h-3 w-8 rounded-full ${camelById.get(camelId)?.colorClass ?? 'bg-stone-300'}`} />
            </li>
          ))}
        </ol>
      </div>
      <ResultList results={summary.results} />
    </div>
  )
}

function FinalSummary({
  game,
  camelById,
}: {
  game: GameState
  camelById: Map<Camel['id'], Camel>
}) {
  const summary = game.finalScoringSummary

  if (!summary) {
    return null
  }

  return (
    <div className="grid gap-4">
      <FinalRankingPanel camelById={camelById} ranking={summary.finalRanking} />
      <div className="grid gap-4 md:grid-cols-2">
        <FinalBetResultsPanel title="Cược thắng chung cuộc" results={summary.winnerBetResults} />
        <FinalBetResultsPanel title="Cược về cuối chung cuộc" results={summary.loserBetResults} />
      </div>
      <div className="rounded-2xl bg-white p-4 shadow-sm">
        <p className="mb-3 font-black">Xếp hạng người chơi cuối cùng</p>
        <ol className="grid gap-2">
          {summary.playerRanking.map((playerId, index) => {
            const player = game.players.find((candidate) => candidate.id === playerId)

            return (
              <li key={playerId} className="flex items-center justify-between">
                <span>
                  {index + 1}. {player?.name ?? playerId}
                </span>
                <span className="font-black">{player?.coins ?? 0} xu</span>
              </li>
            )
          })}
        </ol>
      </div>
    </div>
  )
}

function FinalRankingPanel({
  camelById,
  ranking,
}: {
  camelById: Map<Camel['id'], Camel>
  ranking: RacingCamelId[]
}) {
  return (
    <div className="rounded-2xl bg-white p-4 text-stone-950 shadow-sm">
      <p className="mb-3 font-black">Xếp hạng lạc đà chung cuộc</p>
      <ol className="grid gap-2">
        {ranking.map((camelId, index) => {
          const camel = camelById.get(camelId)

          return (
            <li key={camelId} className="flex items-center justify-between">
              <span>
                {index + 1}. {camel?.name ?? camelId}
              </span>
              <span className={`h-3 w-8 rounded-full ${camel?.colorClass ?? 'bg-stone-300'}`} />
            </li>
          )
        })}
      </ol>
    </div>
  )
}

function FinalBetResultsPanel({ title, results }: { title: string; results: FinalBetResult[] }) {
  return (
    <div className="rounded-2xl bg-white p-4 text-stone-950 shadow-sm">
      <p className="mb-3 font-black">{title}</p>
      <div className="grid gap-2 text-sm font-semibold">
        {results.length > 0 ? (
          results.map((result) => (
            <p key={`${result.type}-${result.order}`} className="rounded-xl bg-[#f4ead6] px-3 py-2">
              #{result.order + 1} {result.playerName}: {result.camelName},{' '}
              {formatCoinChange(result.coinChange)}
            </p>
          ))
        ) : (
          <p>Chưa có cược nào.</p>
        )}
      </div>
    </div>
  )
}

function ResultList({ results }: { results: LegBetResult[] }) {
  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm">
      <p className="mb-3 font-black">Kết quả cược</p>
      <div className="grid gap-2 text-sm font-semibold">
        {results.length > 0 ? (
          results.map((result, index) => (
            <p key={`${result.playerId}-${result.camelId}-${index}`} className="rounded-xl bg-[#f4ead6] px-3 py-2">
              {result.playerName}: {result.camelName} về hạng {result.rankingPosition},{' '}
              {formatCoinChange(result.coinChange)}
            </p>
          ))
        ) : (
          <p>Không có cược chặng nào.</p>
        )}
      </div>
    </div>
  )
}

function DiceList({
  title,
  dice,
  camelById,
}: {
  title: string
  dice: Camel['id'][]
  camelById: Map<Camel['id'], Camel>
}) {
  return (
    <div>
      <p className="mono mb-1.5 text-[0.62rem] font-bold uppercase tracking-[0.14em] text-[var(--ink-soft)]">{title}</p>
      <div className="flex flex-wrap gap-1.5">
        {dice.length > 0 ? (
          dice.map((camelId) => <DiceChip key={camelId} camel={camelById.get(camelId)} />)
        ) : (
          <span className="note-card px-2.5 py-1 text-sm font-semibold">Không có</span>
        )}
      </div>
    </div>
  )
}

function CamelToken({
  camel,
  isLeader = false,
  isLast = false,
  isMoving = false,
  size = 'normal',
  stackIndex = 0,
}: {
  camel: Camel
  isLeader?: boolean
  isLast?: boolean
  isMoving?: boolean
  size?: 'normal' | 'small' | 'track'
  stackIndex?: number
}) {
  const dimensions = {
    small: 'camel-token-small',
    normal: 'camel-token-normal',
    track: 'camel-token-track',
  }[size]

  return (
    <div
      className={`camel-token ${dimensions} ${
        isMoving ? 'camel-hop' : ''
      } ${isLeader ? 'camel-token-leader' : ''} ${isLast ? 'camel-token-last' : ''}`}
      style={{ zIndex: stackIndex + 1 }}
      title={`${camel.kind === 'donkey' ? 'Lừa' : 'Lạc đà'} ${camel.name}`}
    >
      <img
        src={
          camel.kind === 'donkey'
            ? `/donkey_${camel.id === 'donkey-black' ? 'black' : 'white'}.png`
            : `/horse_${camel.id}.png`
        }
        alt=""
        draggable={false}
      />
    </div>
  )
}



function DiceChip({ camel }: { camel: Camel | undefined }) {
  if (!camel) {
    return null
  }

  return (
    <span className="note-card inline-flex items-center gap-1.5 px-2 py-1 text-sm font-extrabold">
      <span className={`h-3.5 w-3.5 rounded-full border border-black/20 ${camel.colorClass}`} />
      {camel.name}
    </span>
  )
}

function StatusRow({ label, camel, tone }: { label: string; camel: Camel | null; tone: 'emerald' | 'rose' }) {
  return (
    <div className={`flex items-center justify-between rounded-lg border-l-[3px] px-2.5 py-1.5 ${tone === 'emerald' ? 'border-[var(--leaf)] bg-[#e7efdf]' : 'border-[var(--coral)] bg-[#f6e3dc]'}`}>
      <span>{label}</span>
      {camel ? (
        <span className="flex items-center gap-2 font-black">
          <span className={`h-3 w-8 rounded-full ${camel.colorClass}`} />
          {camel.name}
        </span>
      ) : (
        <span>Không có</span>
      )}
    </div>
  )
}

function ActionButton({
  label,
  helper,
  disabled,
  tone,
  ariaLabel,
  onClick,
}: {
  label: string
  helper: string
  disabled: boolean
  tone: 'primary' | 'amber' | 'blue' | 'purple'
  ariaLabel: string
  onClick?: () => void
}) {
  const tones = {
    primary: 'border-[var(--leaf-deep)] bg-[var(--leaf)] text-white',
    amber: 'border-[var(--line)] border-l-[3px] border-l-[var(--honey)] bg-[var(--panel)] text-[var(--ink)] hover:bg-[var(--note)]',
    blue: 'border-[var(--line)] border-l-[3px] border-l-[#2563eb] bg-[var(--panel)] text-[var(--ink)] hover:bg-[var(--note)]',
    purple: 'border-[var(--line)] border-l-[3px] border-l-[var(--purple)] bg-[var(--panel)] text-[var(--ink)] hover:bg-[var(--note)]',
  }

  return (
    <button
      className={`btn-tonal w-full rounded-lg px-3 py-2.5 text-left text-sm font-extrabold uppercase tracking-wide ${tones[tone]}`}
      type="button"
      disabled={disabled}
      onClick={onClick}
      title={helper}
      aria-label={ariaLabel}
    >
      {label}
    </button>
  )
}

function LogFilters({
  activeFilter,
  onChange,
}: {
  activeFilter: GameLogCategory | 'all'
  onChange: (filter: GameLogCategory | 'all') => void
}) {
  const filters: Array<GameLogCategory | 'all'> = ['all', 'movement', 'bets', 'scoring', 'system']

  return (
    <div className="mb-2 flex flex-wrap gap-1.5" aria-label="Bộ lọc nhật ký ván chơi">
      {filters.map((filter) => (
        <button
          key={filter}
          className="tab-chip capitalize"
          data-active={activeFilter === filter}
          type="button"
          onClick={() => onChange(filter)}
          aria-pressed={activeFilter === filter}
        >
          {filter === 'all' ? 'tất cả' : formatLogCategory(filter)}
        </button>
      ))}
    </div>
  )
}

function clampWidth(value: number): number {
  return Math.min(460, Math.max(200, value))
}

function ColumnResizer({ onResize }: { onResize: (deltaX: number) => void }) {
  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    event.preventDefault()
    let lastX = event.clientX

    const handleMove = (moveEvent: PointerEvent) => {
      onResize(moveEvent.clientX - lastX)
      lastX = moveEvent.clientX
    }
    const handleUp = () => {
      window.removeEventListener('pointermove', handleMove)
      window.removeEventListener('pointerup', handleUp)
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
    }

    window.addEventListener('pointermove', handleMove)
    window.addEventListener('pointerup', handleUp)
    document.body.style.cursor = 'col-resize'
    document.body.style.userSelect = 'none'
  }

  return (
    <div
      className="group hidden cursor-col-resize items-stretch justify-center bg-[var(--line)] transition-colors hover:bg-[var(--honey)] lg:flex"
      onPointerDown={handlePointerDown}
      role="separator"
      aria-orientation="vertical"
      aria-label="Kéo để đổi kích thước cột"
    />
  )
}

function Panel({
  title,
  icon,
  children,
  bodyClass = '',
  className = '',
  id,
}: {
  title: string
  icon?: string
  children: ReactNode
  bodyClass?: string
  className?: string
  id?: string
}) {
  return (
    <section id={id} className={`border-b border-[var(--line)] px-3 py-2.5 ${className}`}>
      <h2 className="mb-2 flex shrink-0 items-center gap-2">
        <span className="h-3 w-3 shrink-0 rounded-[3px] bg-[var(--leaf)]" aria-hidden="true" />
        <span className="text-[0.68rem] font-extrabold uppercase tracking-[0.16em] text-[var(--ink)]">{title}</span>
        {icon && <span className="text-xs opacity-50" aria-hidden="true">{icon}</span>}
      </h2>
      <div className={bodyClass}>{children}</div>
    </section>
  )
}

function formatGamePhase(phase: GameState['gamePhase']): string {
  const labels: Record<GameState['gamePhase'], string> = {
    setup: 'Thiết lập',
    playing: 'Đang chơi',
    'leg-scoring': 'Tính điểm chặng',
    'final-scoring': 'Tính điểm cuối',
    'game-over': 'Kết thúc',
  }

  return labels[phase]
}

function getIdentityDisabledReason(
  game: GameState,
  multiplayerRoomId: string | null,
  localPlayerId: PlayerId | null,
  isSpectator: boolean,
): string | null {
  if (!multiplayerRoomId) {
    return null
  }

  if (isSpectator) {
    return 'Bạn đang xem với tư cách khán giả.'
  }

  if (!localPlayerId || !game.players.some((player) => player.id === localPlayerId)) {
    return 'Hãy chọn bạn là người chơi nào trên thiết bị này.'
  }

  const currentPlayer = game.players[game.currentPlayerIndex]

  if (currentPlayer.id !== localPlayerId) {
    return `Đang chờ lượt của ${currentPlayer.name}.`
  }

  return null
}

function getDisabledReason(
  phase: GameState['gamePhase'],
  isAITurn = false,
  identityDisabledReason: string | null = null,
): string {
  if (identityDisabledReason) {
    return identityDisabledReason
  }

  if (isAITurn) {
    return 'Máy đang chọn hành động.'
  }

  if (phase === 'leg-scoring') {
    return 'Hãy tính điểm chặng trước khi hành động tiếp.'
  }

  if (phase === 'game-over') {
    return 'Cuộc đua đã hoàn tất.'
  }

  return 'Hiện chưa khả dụng.'
}

function formatLegBets(
  bets: GameState['players'][number]['legBets'],
  camelById: Map<Camel['id'], Camel>,
): string {
  if (bets.length === 0) {
    return 'không có'
  }

  return bets.map((bet) => `${camelById.get(bet.camelId)?.name ?? bet.camelId} +${bet.value}`).join(', ')
}

function formatFinalBets(
  bets: GameState['players'][number]['finalWinnerBets'],
  camelById: Map<Camel['id'], Camel>,
): string {
  if (bets.length === 0) {
    return 'không có'
  }

  return bets.map((bet) => camelById.get(bet.camelId)?.name ?? bet.camelId).join(', ')
}

function formatCoinChange(value: number): string {
  return value >= 0 ? `+${value} xu` : `${value} xu`
}

function formatLogCategory(category: GameLogCategory): string {
  const labels: Record<GameLogCategory, string> = {
    movement: 'di chuyển',
    bets: 'cược',
    scoring: 'tính điểm',
    system: 'hệ thống',
  }

  return labels[category]
}

function getLogCategoryIcon(category: GameLogCategory): string {
  const icons: Record<GameLogCategory, string> = {
    movement: '🐪',
    bets: '🎫',
    scoring: '💰',
    system: '⚙️',
  }

  return icons[category]
}

function formatLogTime(timestamp: number): string {
  return new Intl.DateTimeFormat(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(timestamp))
}
