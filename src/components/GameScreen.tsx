import { getCurrentPlayer, getLastCamel, getLeadingCamel, isRacingCamel } from '../game/createInitialGame'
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
  RacingCamelId,
} from '../types/game'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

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
  onPlaceTrap,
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
  const canAct = game.gamePhase === 'playing' && !isAITurn && !isDiceRolling
  const validTrapSpaces = getValidTrapSpaces(game, currentPlayer.id)

  return (
    <main className="game-screen min-h-screen overflow-x-hidden text-stone-950">
      <div className="mx-auto grid max-w-[1600px] gap-5 px-4 py-4 lg:grid-cols-[300px_minmax(0,1fr)_360px]">
        <header className="sticky top-2 z-30 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-900/10 bg-[#fff4d7]/95 px-5 py-4 shadow-[0_14px_40px_rgba(77,45,18,0.2)] backdrop-blur-sm lg:col-span-3">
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
              <ActionButton
                label="Đặt bẫy sa mạc"
                helper={
                  canAct
                    ? 'Đặt bẫy ốc đảo (+1) hoặc ảo ảnh (-1) lên một ô trống.'
                    : getDisabledReason(game.gamePhase, isAITurn)
                }
                disabled={!canAct || validTrapSpaces.length === 0}
                tone="amber"
                onClick={() => setShowTrapModal(true)}
                ariaLabel="Mở cửa sổ đặt bẫy sa mạc"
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
              />
            </ErrorBoundary>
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
            <div className="fancy-scroll max-h-80 overflow-y-auto pr-1">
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
        title="Đặt bẫy sa mạc"
        eyebrow={currentPlayer.name}
        isOpen={showTrapModal}
        onClose={() => setShowTrapModal(false)}
      >
        <div className="grid gap-4">
          <p className="rounded-xl bg-amber-100 p-3 text-sm font-semibold text-stone-700">
            Lạc đà dừng trên ô có bẫy sẽ tiến thêm (+1) hoặc lùi lại (-1), và chủ bẫy nhận 1 xu.
            Mỗi người chỉ có một bẫy: đặt lần nữa sẽ di chuyển bẫy cũ. Bẫy bị gỡ khi chặng kết thúc.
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
          <div>
            <p className="mb-2 text-xs font-black uppercase tracking-[0.16em] text-stone-700">
              Chọn ô trống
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
                <p className="col-span-6 rounded-xl bg-[#fff9e8] p-3 text-sm font-semibold">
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

const TRACK_RADIUS = 10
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

function spaceAngle(index: number, spaceCount: number): number {
  return ((-90 + (index / spaceCount) * 360) * Math.PI) / 180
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

  addBox(1.2, 0.55, 0.55, 0, 0.65, 0) // body
  if (camel.kind === 'donkey') {
    addBox(0.12, 0.45, 0.12, 0.62, 1.35, -0.12) // ears
    addBox(0.12, 0.45, 0.12, 0.62, 1.35, 0.12)
  } else {
    addBox(0.5, 0.35, 0.45, -0.05, 1.05, 0) // hump
  }
  addBox(0.25, 0.6, 0.25, 0.5, 1.05, 0) // neck
  addBox(0.42, 0.26, 0.3, 0.62, 1.35, 0) // head
  for (const [lx, lz] of [[-0.42, -0.18], [-0.42, 0.18], [0.42, -0.18], [0.42, 0.18]]) {
    addBox(0.16, 0.45, 0.16, lx, 0.22, lz) // legs
  }
  group.userData.baseScale = 1
  return group
}

function addPalmTree(scene: THREE.Scene, x: number, z: number) {
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.2, 2.2, 8),
    new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.9 }),
  )
  trunk.position.set(x, 1.1, z)
  trunk.castShadow = true
  scene.add(trunk)
  const leafMaterial = new THREE.MeshStandardMaterial({ color: 0x2f9e44, roughness: 0.8 })
  for (let i = 0; i < 5; i += 1) {
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 0.35), leafMaterial)
    const angle = (i / 5) * Math.PI * 2
    leaf.position.set(x + Math.cos(angle) * 0.6, 2.25, z + Math.sin(angle) * 0.6)
    leaf.rotation.y = -angle
    leaf.rotation.z = 0.35
    leaf.castShadow = true
    scene.add(leaf)
  }
}

function addCactus(scene: THREE.Scene, x: number, z: number) {
  const material = new THREE.MeshStandardMaterial({ color: 0x3a7d44, roughness: 0.8 })
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 1.6, 10), material)
  body.position.set(x, 0.8, z)
  body.castShadow = true
  scene.add(body)
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.7, 8), material)
  arm.position.set(x + 0.35, 1.0, z)
  arm.rotation.z = Math.PI / 4
  arm.castShadow = true
  scene.add(arm)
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
  const containerRef = useRef<HTMLDivElement>(null)
  const applyStateRef = useRef<((g: GameState) => void) | null>(null)
  const gameRef = useRef(game)
  gameRef.current = game

  useEffect(() => {
    const container = containerRef.current
    if (!container) {
      return
    }

    const spaceCount = gameRef.current.board.length
    const finishLine = gameRef.current.finishLine

    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0xfde7b8)
    scene.fog = new THREE.Fog(0xfde7b8, 40, 80)

    const camera = new THREE.PerspectiveCamera(50, container.clientWidth / Math.max(container.clientHeight, 1), 0.1, 200)
    camera.position.set(0, 15, 19)

    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(container.clientWidth, container.clientHeight)
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    container.appendChild(renderer.domElement)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.maxPolarAngle = Math.PI / 2.15
    controls.minDistance = 6
    controls.maxDistance = 45
    controls.target.set(0, 0, 0)

    scene.add(new THREE.AmbientLight(0xfff4d7, 0.85))
    const sun = new THREE.DirectionalLight(0xffffff, 1.6)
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
      new THREE.CircleGeometry(35, 64),
      new THREE.MeshStandardMaterial({ color: 0xe8c57a, roughness: 1 }),
    )
    ground.rotation.x = -Math.PI / 2
    ground.receiveShadow = true
    scene.add(ground)

    // Track ring base
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(TRACK_RADIUS - 1.6, TRACK_RADIUS + 1.6, 64),
      new THREE.MeshStandardMaterial({ color: 0xd9a85c, roughness: 0.95 }),
    )
    ring.rotation.x = -Math.PI / 2
    ring.position.y = 0.02
    ring.receiveShadow = true
    scene.add(ring)

    // Track space tiles + number labels
    const tiles: THREE.Mesh[] = []
    const trapMarkers: Array<{
      group: THREE.Group
      disc: THREE.Mesh
      plus: THREE.Sprite
      minus: THREE.Sprite
    }> = []
    for (let i = 0; i < spaceCount; i += 1) {
      const angle = spaceAngle(i, spaceCount)
      const x = Math.cos(angle) * TRACK_RADIUS
      const z = Math.sin(angle) * TRACK_RADIUS
      const isFinish = i === finishLine
      const tileMaterial = new THREE.MeshStandardMaterial({
        color: isFinish ? 0x16a34a : i % 2 === 0 ? 0xf3d9a4 : 0xeac484,
        roughness: 0.85,
      })
      const tile = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.18, 2.4), tileMaterial)
      tile.position.set(x, 0.09, z)
      tile.rotation.y = -angle
      tile.receiveShadow = true
      tile.userData.baseColor = tileMaterial.color.getHex()
      tiles.push(tile)
      scene.add(tile)

      const label = makeTextSprite(String(i), isFinish ? '#14532d' : '#3f2a14')
      label.position.set(x * 1.18, 0.7, z * 1.18)
      scene.add(label)
      if (i === 0 || isFinish) {
        const flag = makeTextSprite(i === 0 ? '🏁' : '🏆')
        flag.position.set(x * 1.18, 1.7, z * 1.18)
        scene.add(flag)
      }

      // Hidden trap marker, toggled from game state
      const markerGroup = new THREE.Group()
      markerGroup.position.set(x, 0.18, z)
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
    pyramid.position.y = 2.1
    pyramid.rotation.y = Math.PI / 4
    pyramid.castShadow = true
    scene.add(pyramid)

    // Oasis
    const oasis = new THREE.Mesh(
      new THREE.CircleGeometry(1.6, 40),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.25, metalness: 0.2 }),
    )
    oasis.rotation.x = -Math.PI / 2
    oasis.position.set(4.6, 0.03, 2.6)
    scene.add(oasis)

    addPalmTree(scene, 5.8, 1.2)
    addPalmTree(scene, 3.6, 4.2)
    addPalmTree(scene, -14.5, -13)
    addCactus(scene, -4.6, 3.4)
    addCactus(scene, 14, 13.5)
    addCactus(scene, -15, 12)

    // Camel meshes — one persistent group per camel, lerped toward targets
    const camelGroups = new Map<Camel['id'], THREE.Group>()
    for (const camel of gameRef.current.camels) {
      const group = buildCamel3D(camel)
      group.userData.target = new THREE.Vector3(0, 0, 0)
      group.userData.targetRotY = 0
      camelGroups.set(camel.id, group)
      scene.add(group)
    }

    applyStateRef.current = (state: GameState) => {
      const count = state.board.length
      for (const space of state.board) {
        const angle = spaceAngle(space.index, count)
        const x = Math.cos(angle) * TRACK_RADIUS
        const z = Math.sin(angle) * TRACK_RADIUS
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
        space.camels.forEach((camelId, stackIndex) => {
          const group = camelGroups.get(camelId)
          if (group) {
            group.userData.target.set(x, 0.09 + stackIndex * CAMEL_STACK_HEIGHT, z)
            // Donkeys race the opposite direction, so they face backwards
            const isDonkey = camelId === 'donkey-black' || camelId === 'donkey-white'
            group.userData.targetRotY = -angle - Math.PI / 2 + (isDonkey ? Math.PI : 0)
          }
        })
      }
    }
    applyStateRef.current(gameRef.current)
    // Snap to initial positions so camels don't fly in from origin on mount
    for (const group of camelGroups.values()) {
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

    let frameId = 0
    const animate = () => {
      frameId = requestAnimationFrame(animate)
      controls.update()

      for (const group of camelGroups.values()) {
        group.position.lerp(group.userData.target, 0.08)
        let delta = group.userData.targetRotY - group.rotation.y
        delta = Math.atan2(Math.sin(delta), Math.cos(delta))
        group.rotation.y += delta * 0.08
      }

      raycaster.setFromCamera(pointer, camera)
      const camelHits = raycaster.intersectObjects([...camelGroups.values()], true)
      const nextCamel = camelHits.length > 0
        ? ([...camelGroups.values()].find((g) => camelHits[0].object.parent === g) ?? null)
        : null
      if (hoveredCamel !== nextCamel) {
        hoveredCamel?.scale.setScalar(1)
        hoveredCamel = nextCamel
        hoveredCamel?.scale.setScalar(1.12)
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
      controls.dispose()
      applyStateRef.current = null
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.Sprite) {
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
    // Rebuild the whole scene if a new game uses a different track length
  }, [game.board.length])

  useEffect(() => {
    applyStateRef.current?.(game)
  }, [game])

  return (
    <div
      ref={containerRef}
      className="h-[420px] w-full overflow-hidden rounded-2xl shadow-inner sm:h-[520px]"
      aria-label="Đường đua vòng tròn 3D"
      title={`Dẫn đầu: ${camelById.get(leadingCamelId ?? '' as Camel['id'])?.name ?? '—'} / Cuối: ${camelById.get(lastCamelId ?? '' as Camel['id'])?.name ?? '—'}${movingCamelId ? ` / Vừa đi: ${camelById.get(movingCamelId)?.name ?? ''}` : ''}`}
    />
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
    <section className="rounded-2xl border border-amber-900/10 bg-[#fff4d7] p-4 shadow-[0_14px_36px_rgba(77,45,18,0.18)]">
      <h2 className="mb-3 flex items-center gap-2 text-xl font-black">
        <span className="h-4 w-1.5 rounded-full bg-orange-500" aria-hidden="true" />
        {title}
      </h2>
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
