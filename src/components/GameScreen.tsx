import { getCurrentPlayer, getLastCamel, getLeadingCamel, isRacingCamel } from '../game/createInitialGame'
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
  RacingCamelId,
} from '../types/game'
import { useMemo, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'

interface GameScreenProps {
  game: GameState
  lastDiceRoll: DiceRoll | null
  onBackToSetup: () => void
  onRollDice: () => void
  onScoreLeg: () => void
  onTakeLegBet: (camelId: RacingCamelId) => void
  onPlaceFinalBet: (camelId: RacingCamelId, type: FinalBetType) => void
  canUndo: boolean
  isAITurn: boolean
  isDiceRolling: boolean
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
  canUndo,
  isAITurn,
  isDiceRolling,
  onUndo,
  onResetGame,
}: GameScreenProps) {
  const [finalBetModalType, setFinalBetModalType] = useState<FinalBetType | null>(null)
  const [showLegSummary, setShowLegSummary] = useState(false)
  const [showFinalSummary, setShowFinalSummary] = useState(false)
  const [showHowToPlay, setShowHowToPlay] = useState(false)
  const [finalBetConfirmation, setFinalBetConfirmation] = useState<string | null>(null)
  const [logFilter, setLogFilter] = useState<GameLogCategory | 'all'>('all')
  const currentPlayer = getCurrentPlayer(game)
  const leadingCamel = getLeadingCamel(game)
  const lastCamel = getLastCamel(game)
  const camelById = useMemo(() => new Map(game.camels.map((camel) => [camel.id, camel])), [game.camels])
  const playerRanking = [...game.players].sort((left, right) => right.coins - left.coins)
  const newestLogEntries = [...game.gameLog]
    .filter((entry) => logFilter === 'all' || entry.category === logFilter)
    .reverse()
  const canAct = game.gamePhase === 'playing' && !isAITurn && !isDiceRolling

  return (
    <main className="game-screen min-h-screen overflow-x-hidden text-stone-950">
      <div className="mx-auto grid max-w-[1600px] gap-5 px-4 py-4 lg:grid-cols-[300px_minmax(0,1fr)_360px]">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#fff4d7] px-5 py-4 shadow-[0_14px_40px_rgba(77,45,18,0.2)] lg:col-span-3">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.22em] text-orange-900">
              Chặng {game.currentLeg} / {formatGamePhase(game.gamePhase)}
            </p>
            <h1 className="text-3xl font-black">Đua Lạc Đà Sa Mạc</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <button className="soft-button" type="button" onClick={() => setShowHowToPlay(true)}>
              Cách chơi
            </button>
            <button
              className="soft-button"
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              aria-label="Hoàn tác hành động gần nhất"
              title={canUndo ? 'Hoàn tác hành động gần nhất.' : 'Hiện chưa thể hoàn tác.'}
            >
              Hoàn tác
            </button>
            <button
              className="soft-button"
              type="button"
              onClick={onResetGame}
              aria-label="Đặt lại ván chơi và xóa ván đã lưu"
            >
              Đặt lại
            </button>
            <button className="soft-button" type="button" onClick={onBackToSetup}>
              Thiết lập
            </button>
          </div>
        </header>

        <aside className="grid content-start gap-5">
          <Panel title="Người đang chơi">
            <CurrentPlayerCard
              currentPlayer={currentPlayer}
              game={game}
              camelById={camelById}
              isAITurn={isAITurn}
            />
          </Panel>

          <Panel title="Hành động">
            <div className="grid gap-3">
              <ActionButton
                label="Tung xúc xắc"
                helper={canAct ? 'Chọn ngẫu nhiên một xúc xắc lạc đà, +1 xu.' : getDisabledReason(game.gamePhase, isAITurn)}
                disabled={!canAct}
                tone="orange"
                onClick={onRollDice}
                ariaLabel="Tung ngẫu nhiên một xúc xắc lạc đà còn lại"
              />
              <ActionButton
                label="Lấy vé cược chặng"
                helper={canAct ? 'Chọn một vé trong khu cược.' : getDisabledReason(game.gamePhase, isAITurn)}
                disabled
                tone="amber"
                ariaLabel="Lấy một vé cược chặng trong khu cược"
              />
              <ActionButton
                label="Cược thắng chung cuộc"
                helper={canAct ? 'Được giữ nửa bí mật đến lúc tính điểm cuối.' : getDisabledReason(game.gamePhase, isAITurn)}
                disabled={!canAct}
                tone="blue"
                onClick={() => setFinalBetModalType('winner')}
                ariaLabel="Mở cửa sổ cược thắng chung cuộc"
              />
              <ActionButton
                label="Cược về cuối"
                helper={canAct ? 'Được giữ nửa bí mật đến lúc tính điểm cuối.' : getDisabledReason(game.gamePhase, isAITurn)}
                disabled={!canAct}
                tone="purple"
                onClick={() => setFinalBetModalType('loser')}
                ariaLabel="Mở cửa sổ cược về cuối chung cuộc"
              />
              <button
                className="rounded-xl bg-emerald-600 px-4 py-3 text-sm font-black text-white shadow-[0_5px_0_#14532d] transition hover:bg-emerald-500 active:translate-y-0.5 active:shadow-none disabled:cursor-not-allowed disabled:opacity-45"
                type="button"
                disabled={game.gamePhase !== 'leg-scoring'}
                onClick={onScoreLeg}
                title={game.gamePhase === 'leg-scoring' ? 'Tính các vé cược chặng đang có.' : 'Khả dụng sau khi cả bảy xúc xắc đã được tung.'}
                aria-label="Tính điểm chặng hiện tại"
              >
                Tính điểm chặng
              </button>
            </div>
          </Panel>

          <Panel title="Tình trạng cuộc đua">
            <div className="grid gap-2 text-sm font-semibold">
              <StatusRow label="Dẫn đầu" camel={leadingCamel} tone="emerald" />
              <StatusRow label="Cuối đoàn" camel={lastCamel} tone="rose" />
              <p className="rounded-xl bg-[#fff9e8] p-3">
                Cược thắng chung cuộc: <strong>{game.finalWinnerBets.length}</strong>
              </p>
              <p className="rounded-xl bg-[#fff9e8] p-3">
                Cược về cuối: <strong>{game.finalLoserBets.length}</strong>
              </p>
            </div>
          </Panel>

          <Panel title="Tóm tắt luật">
            <RulesSummaryCard />
          </Panel>
        </aside>

        <section className="grid min-w-0 content-start gap-5">
          {game.gamePhase === 'game-over' && game.finalScoringSummary && (
            <section className="rounded-2xl bg-stone-950 p-5 text-amber-100 shadow-[0_18px_45px_rgba(46,28,12,0.25)]">
              <p className="text-xs font-black uppercase tracking-[0.22em] text-amber-300">
                Kết thúc ván
              </p>
              <h2 className="mt-1 text-3xl font-black">{game.winner?.name ?? 'Không ai'} thắng.</h2>
              <button
                className="mt-4 rounded-xl bg-amber-300 px-4 py-3 text-sm font-black text-stone-950"
                type="button"
                onClick={() => setShowFinalSummary(true)}
              >
                Xem tính điểm cuối
              </button>
            </section>
          )}

          <Panel title="Đường đua">
            <RaceBoard
              game={game}
              camelById={camelById}
              leadingCamelId={leadingCamel?.id}
              lastCamelId={lastCamel?.id}
              movingCamelId={lastDiceRoll?.camelId}
            />
          </Panel>

          <div className="grid gap-5 xl:grid-cols-[1fr_1.2fr]">
            <Panel title="Tháp xúc xắc">
              <DicePanel game={game} lastDiceRoll={lastDiceRoll} camelById={camelById} />
            </Panel>

            <Panel title="Khu cược chặng">
              <BettingMarket
                game={game}
                isAITurn={isAITurn}
                onTakeLegBet={onTakeLegBet}
              />
            </Panel>
          </div>
        </section>

        <aside className="grid content-start gap-5">
          <Panel title="Bảng điểm">
            <Scoreboard players={playerRanking} currentPlayerId={currentPlayer.id} camelById={camelById} />
          </Panel>

          {game.lastLegScoringSummary && (
            <Panel title={`Kết quả chặng ${game.lastLegScoringSummary.leg}`}>
              <button
                className="w-full rounded-xl bg-stone-950 px-4 py-3 text-sm font-black text-amber-100"
                type="button"
                onClick={() => setShowLegSummary(true)}
              >
                Mở tóm tắt
              </button>
            </Panel>
          )}

          <Panel title="Nhật ký ván chơi">
            <LogFilters activeFilter={logFilter} onChange={setLogFilter} />
            <div className="max-h-80 overflow-y-auto pr-1">
              <div className="grid gap-2">
                {newestLogEntries.map((entry, index) => (
                  <p
                    key={entry.id}
                    className={`rounded-xl p-3 text-sm font-semibold ${
                      index === 0 ? 'bg-amber-200 text-stone-950' : 'bg-[#fff9e8] text-stone-700'
                    }`}
                  >
                    <span className="mb-1 block text-xs font-black uppercase tracking-[0.14em] opacity-70">
                      Lượt {entry.turn + 1} / {formatLogTime(entry.timestamp)} / {formatLogCategory(entry.category)}
                    </span>
                    {entry.text}
                  </p>
                ))}
                {newestLogEntries.length === 0 && (
                  <p className="rounded-xl bg-[#fff9e8] p-3 text-sm font-semibold text-stone-700">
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
                    setFinalBetConfirmation(
                      `${currentPlayer.name} đã khóa một cược ${formatFinalBetType(finalBetModalType)} chung cuộc.`,
                    )
                    setFinalBetModalType(null)
                  }
                }}
              >
                <span>{camel.name}</span>
                <CamelToken camel={camel} size="small" />
              </button>
            ))}
          </div>
          {finalBetConfirmation && (
            <p className="rounded-xl bg-emerald-100 p-3 text-sm font-black text-emerald-950">
              {finalBetConfirmation}
            </p>
          )}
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
  return (
    <div className="grid gap-3 text-sm font-semibold text-stone-700">
      <div className="rounded-xl bg-[#fff9e8] p-3">
        <p className="font-black text-stone-950">Lượt chơi</p>
        <p>Tung xúc xắc, lấy vé cược chặng hoặc đặt cược thắng/về cuối chung cuộc.</p>
      </div>
      <div className="rounded-xl bg-[#fff9e8] p-3">
        <p className="font-black text-stone-950">Chồng lạc đà</p>
        <p>Lạc đà phía dưới kéo theo mọi lạc đà phía trên khi di chuyển.</p>
      </div>
      <div className="rounded-xl bg-[#fff9e8] p-3">
        <p className="font-black text-stone-950">Hai chú lừa</p>
        <p>Lừa đi ngược chiều, có thể kéo chồng phía trên lùi xa đích và không được xếp hạng.</p>
      </div>
      <div className="rounded-xl bg-[#fff9e8] p-3">
        <p className="font-black text-stone-950">Tính điểm</p>
        <p>Cược chặng tính sau mọi xúc xắc. Cược chung cuộc tính khi cán đích.</p>
      </div>
    </div>
  )
}

function RaceBoard({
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
  const spaceCount = game.board.length

  return (
    <div className="race-board-shell">
      <div className="race-board" aria-label="Đường đua vòng tròn">
        <div className="race-track-ring" aria-hidden="true" />

        <div className="race-board-center" aria-hidden="true">
          <div className="center-sun" />
          <img className="center-pyramid center-pyramid-back" src="/pyramid.png" alt="" />
          <img className="center-pyramid center-pyramid-front" src="/pyramid.png" alt="" />
          <img className="center-oasis" src="/oasis.png" alt="" />
          <img className="center-palm" src="/coconut.png" alt="" />
          <img className="center-cactus" src="/cactus.png" alt="" />
          <div className="center-banner">
            <span>CAMEL UP</span>
            <small>DESERT CUP</small>
          </div>
        </div>

        {game.board.map((space) => {
          const camels = space.camels
            .map((camelId) => camelById.get(camelId))
            .filter((camel): camel is Camel => Boolean(camel))
          const containsLeader = camels.some((camel) => camel.id === leadingCamelId)
          const containsLast = camels.some((camel) => camel.id === lastCamelId)
          const visualGroups = getCamelVisualGroups(camels)
          const angle = -90 + (space.index / spaceCount) * 360
          const positionStyle = {
            '--space-x': `${50 + Math.cos((angle * Math.PI) / 180) * 43}%`,
            '--space-y': `${50 + Math.sin((angle * Math.PI) / 180) * 43}%`,
          } as CSSProperties

          return (
            <div
              key={space.index}
              style={positionStyle}
              className={`race-space ${
                space.index === game.finishLine
                  ? 'race-space-finish'
                  : containsLeader
                    ? 'race-space-leader'
                    : containsLast
                      ? 'race-space-last'
                      : ''
              }`}
            >
              <div className="race-space-label">
                <span>{space.index}</span>
                {space.index === 0 && <small>START</small>}
                {space.index === game.finishLine && (
                  <small>FINISH</small>
                )}
              </div>
              <div className={`race-camel-groups race-camel-groups-${visualGroups.length}`}>
                {visualGroups.map((group, groupIndex) => {
                  const formationPosition = getFormationPosition(visualGroups.length, groupIndex)
                  const isRealStack = group.length > 1 && group[0].stackId !== null

                  return (
                    <div
                      key={group[0].stackId ?? group[0].id}
                      className={`race-camel-group ${isRealStack ? 'race-camel-group-stacked' : ''}`}
                      style={{
                        '--group-x': `${formationPosition.x}%`,
                        '--group-y': `${formationPosition.y}%`,
                      } as CSSProperties}
                    >
                      {group.map((camel, stackIndex) => (
                        <CamelToken
                          key={camel.id}
                          camel={camel}
                          isLeader={camel.id === leadingCamelId}
                          isLast={camel.id === lastCamelId}
                          isMoving={camel.id === movingCamelId}
                          size="track"
                          stackIndex={isRealStack ? stackIndex : 0}
                        />
                      ))}
                    </div>
                  )
                })}
              </div>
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
    <div className="grid gap-4">
      <div
        key={lastDiceRoll ? `${lastDiceRoll.camelId}-${lastDiceRoll.value}-${game.rolledDiceThisLeg.length}` : 'waiting'}
        className="rounded-2xl bg-white p-4 text-center shadow-md"
      >
        {lastDiceRoll ? (
          <div className="camel-hop">
            <p className="text-xs font-black uppercase tracking-[0.18em] text-stone-600">
              Lần tung gần nhất
            </p>
            <div className="mt-3 flex items-center justify-center gap-3">
              <DiceChip camel={camelById.get(lastDiceRoll.camelId)} />
              <span className="rounded-xl bg-amber-200 px-5 py-3 text-4xl font-black shadow-inner">
                {lastDiceRoll.value}
              </span>
            </div>
          </div>
        ) : (
          <p className="py-6 text-sm font-black uppercase tracking-[0.16em] text-stone-500">
            Đang chờ tung xúc xắc
          </p>
        )}
      </div>

      <DiceList title="Xúc xắc còn lại" dice={game.availableDice} camelById={camelById} />
      <div>
        <p className="mb-2 text-xs font-black uppercase tracking-[0.16em] text-stone-700">
          Đã tung trong chặng này
        </p>
        <div className="flex flex-wrap gap-2">
          {game.rolledDiceThisLeg.length > 0 ? (
            game.rolledDiceThisLeg.map((roll, index) => (
              <span key={`${roll.camelId}-${index}`} className="rounded-xl bg-white px-2 py-1 text-sm font-black shadow-sm">
                {camelById.get(roll.camelId)?.name ?? roll.camelId} {roll.value}
              </span>
            ))
          ) : (
            <span className="rounded-xl bg-[#fff9e8] px-3 py-2 text-sm font-semibold">
              Chưa có
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

function BettingMarket({
  game,
  isAITurn,
  onTakeLegBet,
}: {
  game: GameState
  isAITurn: boolean
  onTakeLegBet: (camelId: RacingCamelId) => void
}) {
  return (
    <div className="grid gap-3">
      {game.camels.filter(isRacingCamel).map((camel) => {
        const tickets = game.legBetTickets
          .filter((ticket) => ticket.camelId === camel.id)
          .sort((left, right) => right.value - left.value)
        const topAvailableTicket = tickets.find((ticket) => ticket.takenByPlayerId === null)

        return (
          <article key={camel.id} className="rounded-2xl bg-white p-3 shadow-md">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className={`h-5 w-10 rounded-full border border-stone-900/20 ${camel.colorClass}`} />
                <p className="font-black">{camel.name}</p>
              </div>
              <p className="text-xs font-black uppercase tracking-[0.14em] text-stone-500">
                cược dẫn đầu
              </p>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {tickets.map((ticket) => {
                const isTaken = ticket.takenByPlayerId !== null
                const isClickable =
                  game.gamePhase === 'playing' && !isAITurn && ticket.id === topAvailableTicket?.id

                return (
                  <button
                    key={ticket.id}
                    className={`rounded-xl border px-2 py-3 text-center shadow-sm transition ${
                      isClickable
                        ? 'border-stone-900 bg-amber-200 hover:-translate-y-0.5 hover:bg-amber-100'
                        : 'border-stone-900/10 bg-stone-100 opacity-50'
                    }`}
                    type="button"
                    disabled={!isClickable}
                    onClick={() => onTakeLegBet(camel.id)}
                    title={
                      isTaken
                        ? 'Vé đã được lấy.'
                        : isClickable
                          ? 'Lấy vé này và kết thúc lượt.'
                          : 'Phải lấy vé cao hơn trước.'
                    }
                  >
                    <span className="block text-lg font-black">+{ticket.value}</span>
                    <span className="text-xs font-bold text-stone-600">
                      {isTaken ? 'Đã lấy' : isClickable ? 'Lấy' : 'Chờ'}
                    </span>
                  </button>
                )
              })}
            </div>
            {!topAvailableTicket && (
              <p className="mt-2 text-xs font-black uppercase tracking-[0.12em] text-stone-500">
                Hết vé
              </p>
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
}: {
  players: GameState['players']
  currentPlayerId: string
  camelById: Map<Camel['id'], Camel>
}) {
  return (
    <div className="grid gap-3">
      {players.map((player, index) => (
        <article
          key={player.id}
          className={`rounded-2xl p-3 shadow-sm ${
            player.id === currentPlayerId ? 'bg-stone-950 text-amber-100' : 'bg-white'
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.16em] opacity-70">
                Hạng {index + 1}
              </p>
              <p className="text-lg font-black">{player.name}</p>
              {player.isAI && (
                <p className="mt-1 text-xs font-black uppercase tracking-[0.14em] opacity-70">
                  Người chơi máy
                </p>
              )}
            </div>
            <p className="rounded-full bg-amber-200 px-3 py-1 text-sm font-black text-stone-950">
              {player.coins} xu
            </p>
          </div>
          <div className="mt-3 grid gap-1 text-xs font-semibold">
            <p>Cược chặng: {formatLegBets(player.legBets, camelById)}</p>
            <p>
              Cược chung cuộc: {player.finalWinnerBets.length} thắng / {player.finalLoserBets.length}{' '}
              về cuối
            </p>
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
}: {
  currentPlayer: GameState['players'][number]
  game: GameState
  camelById: Map<Camel['id'], Camel>
  isAITurn: boolean
}) {
  return (
    <div className="rounded-2xl bg-stone-950 p-4 text-amber-100 shadow-md">
      <p className="text-xs font-black uppercase tracking-[0.18em] text-amber-300">Đang tới lượt</p>
      <p className="mt-2 text-3xl font-black">{currentPlayer.name}</p>
      {currentPlayer.isAI && (
        <p className="mt-2 rounded-full bg-amber-300 px-3 py-1 text-sm font-black text-stone-950">
          Người chơi máy
        </p>
      )}
      {isAITurn && (
        <p className="mt-3 rounded-xl bg-blue-200 px-3 py-2 text-sm font-black text-blue-950">
          Máy đang suy nghĩ...
        </p>
      )}
      <p className="mt-1 font-bold">{currentPlayer.coins} xu</p>
      <p className="mt-3 text-sm text-amber-200">
        Xúc xắc còn: {game.availableDice.length} / Đã tung: {game.rolledDiceThisLeg.length}
      </p>
      <div className="mt-4 grid gap-2 text-sm">
        <p className="font-black uppercase tracking-[0.14em] text-amber-300">Cược bạn thấy</p>
        <p>Chặng: {formatLegBets(currentPlayer.legBets, camelById)}</p>
        <p>Thắng: {formatFinalBets(currentPlayer.finalWinnerBets, camelById)}</p>
        <p>Về cuối: {formatFinalBets(currentPlayer.finalLoserBets, camelById)}</p>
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
            <p key={`${result.type}-${result.order}`} className="rounded-xl bg-[#fff9e8] px-3 py-2">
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
            <p key={`${result.playerId}-${result.camelId}-${index}`} className="rounded-xl bg-[#fff9e8] px-3 py-2">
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
      <p className="mb-2 text-xs font-black uppercase tracking-[0.16em] text-stone-700">{title}</p>
      <div className="flex flex-wrap gap-2">
        {dice.length > 0 ? (
          dice.map((camelId) => <DiceChip key={camelId} camel={camelById.get(camelId)} />)
        ) : (
          <span className="rounded-xl bg-[#fff9e8] px-3 py-2 text-sm font-semibold">Không có</span>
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

function getCamelVisualGroups(camels: Camel[]): Camel[][] {
  const groups = new Map<string, Camel[]>()

  camels.forEach((camel) => {
    const groupKey = camel.stackId ?? `independent-${camel.id}`
    const group = groups.get(groupKey) ?? []

    group.push(camel)
    groups.set(groupKey, group)
  })

  return [...groups.values()].map((group) =>
    [...group].sort((left, right) => left.stackIndex - right.stackIndex),
  )
}

function getFormationPosition(count: number, index: number): { x: number; y: number } {
  const formations: Record<number, Array<{ x: number; y: number }>> = {
    1: [{ x: 50, y: 62 }],
    2: [{ x: 30, y: 62 }, { x: 70, y: 62 }],
    3: [{ x: 50, y: 40 }, { x: 27, y: 72 }, { x: 73, y: 72 }],
    4: [{ x: 28, y: 43 }, { x: 72, y: 43 }, { x: 28, y: 76 }, { x: 72, y: 76 }],
    5: [
      { x: 50, y: 34 },
      { x: 24, y: 57 },
      { x: 76, y: 57 },
      { x: 34, y: 80 },
      { x: 66, y: 80 },
    ],
    6: [
      { x: 28, y: 32 },
      { x: 72, y: 32 },
      { x: 20, y: 61 },
      { x: 80, y: 61 },
      { x: 34, y: 83 },
      { x: 66, y: 83 },
    ],
    7: [
      { x: 50, y: 27 },
      { x: 23, y: 42 },
      { x: 77, y: 42 },
      { x: 17, y: 70 },
      { x: 83, y: 70 },
      { x: 37, y: 84 },
      { x: 63, y: 84 },
    ],
  }

  return formations[Math.min(count, 7)]?.[index] ?? { x: 50, y: 62 }
}

function DiceChip({ camel }: { camel: Camel | undefined }) {
  if (!camel) {
    return null
  }

  return (
    <span className="inline-flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm font-black shadow-sm">
      <span className={`h-4 w-4 rounded-full border border-stone-900/30 ${camel.colorClass}`} />
      {camel.name}
    </span>
  )
}

function StatusRow({ label, camel, tone }: { label: string; camel: Camel | null; tone: 'emerald' | 'rose' }) {
  return (
    <div className={`flex items-center justify-between rounded-xl p-3 ${tone === 'emerald' ? 'bg-emerald-100' : 'bg-rose-100'}`}>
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
  tone: 'orange' | 'amber' | 'blue' | 'purple'
  ariaLabel: string
  onClick?: () => void
}) {
  const tones = {
    orange: 'bg-orange-500 text-white shadow-[0_5px_0_#9a3412]',
    amber: 'bg-amber-200 text-stone-950 shadow-[0_5px_0_#b45309]',
    blue: 'bg-blue-600 text-white shadow-[0_5px_0_#1d4ed8]',
    purple: 'bg-purple-600 text-white shadow-[0_5px_0_#6d28d9]',
  }

  return (
    <div>
      <button
        className={`w-full rounded-xl px-4 py-3 text-left font-black transition hover:-translate-y-0.5 active:translate-y-0.5 active:shadow-none disabled:cursor-not-allowed disabled:opacity-45 ${tones[tone]}`}
        type="button"
        disabled={disabled}
        onClick={onClick}
        title={helper}
        aria-label={ariaLabel}
      >
        {label}
      </button>
      <p className="mt-1 text-xs font-semibold text-stone-600">{helper}</p>
    </div>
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
    <div className="mb-3 flex flex-wrap gap-2" aria-label="Bộ lọc nhật ký ván chơi">
      {filters.map((filter) => (
        <button
          key={filter}
          className={`rounded-full px-3 py-1.5 text-xs font-black capitalize transition ${
            activeFilter === filter
              ? 'bg-stone-950 text-amber-100'
              : 'bg-[#fff9e8] text-stone-700 hover:bg-amber-100'
          }`}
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

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl bg-[#fff4d7] p-4 shadow-[0_14px_36px_rgba(77,45,18,0.18)]">
      <h2 className="mb-3 text-xl font-black">{title}</h2>
      {children}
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

function getDisabledReason(phase: GameState['gamePhase'], isAITurn = false): string {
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

function formatFinalBetType(type: FinalBetType): string {
  return type === 'winner' ? 'thắng' : 'về cuối'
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

function formatLogTime(timestamp: number): string {
  return new Intl.DateTimeFormat(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(timestamp))
}
