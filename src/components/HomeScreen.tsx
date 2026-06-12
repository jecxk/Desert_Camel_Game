import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { HowToPlayGuide } from './HowToPlayGuide'
import { Modal } from './Modal'
import type { PlayerSetup } from '../types/game'

interface HomeScreenProps {
  hasSavedGame: boolean
  onContinueSavedGame: () => void
  onStartGame: (players: PlayerSetup[], finishLine: number) => void
  multiplayerRoomId: string | null
  multiplayerRoomUrl: string | null
  onCreateMultiplayerRoom: () => void
  onCopyMultiplayerLink: () => void
}

const trackLengthOptions = [10, 12, 14, 16, 18, 20, 24]

const playerCountOptions = Array.from({ length: 7 }, (_, index) => index + 2)
const defaultBotNames = ['Máy Omar', 'Máy Lina', 'Máy Cát', 'Máy Gió', 'Máy Nắng', 'Máy Mira']

const playerBadgeColors = [
  'bg-red-500',
  'bg-blue-500',
  'bg-green-500',
  'bg-yellow-400',
  'bg-purple-500',
  'bg-pink-500',
  'bg-cyan-500',
  'bg-orange-500',
]

export function HomeScreen({
  hasSavedGame,
  onContinueSavedGame,
  onStartGame,
  multiplayerRoomId,
  multiplayerRoomUrl,
  onCreateMultiplayerRoom,
  onCopyMultiplayerLink,
}: HomeScreenProps) {
  const [playerCount, setPlayerCount] = useState(4)
  const [trackLength, setTrackLength] = useState(16)
  const [playerNames, setPlayerNames] = useState<string[]>(
    Array.from({ length: 8 }, (_, index) => `Người chơi ${index + 1}`),
  )
  const [playerTypes, setPlayerTypes] = useState<Array<'human' | 'ai'>>(
    Array.from({ length: 8 }, () => 'human'),
  )
  const [showHowToPlay, setShowHowToPlay] = useState(false)
  const [showRulesModal, setShowRulesModal] = useState(false)
  const activePlayers = useMemo(
    () =>
      playerNames.slice(0, playerCount).map((name, index) => ({
        name: name.trim(),
        isAI: playerTypes[index] === 'ai',
      })),
    [playerCount, playerNames, playerTypes],
  )
  const activeNames = activePlayers.map((player) => player.name)
  const duplicateNames = activeNames.filter(
    (name, index) =>
      name.length > 0 &&
      activeNames.findIndex((candidate) => candidate.toLowerCase() === name.toLowerCase()) !==
        index,
  )
  const hasEmptyNames = activeNames.some((name) => name.length === 0)
  const hasDuplicateNames = duplicateNames.length > 0
  const canStart = !hasEmptyNames && !hasDuplicateNames

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (canStart) {
      onStartGame(activePlayers, trackLength)
    }
  }

  function updatePlayerName(index: number, value: string) {
    setPlayerNames((names) =>
      names.map((name, nameIndex) => (nameIndex === index ? value : name)),
    )
  }

  function updatePlayerType(index: number, type: 'human' | 'ai') {
    setPlayerTypes((types) => types.map((playerType, typeIndex) => (typeIndex === index ? type : playerType)))

    if (type === 'ai') {
      setPlayerNames((names) =>
        names.map((name, nameIndex) =>
          nameIndex === index ? defaultBotNames[index % defaultBotNames.length] : name,
        ),
      )
    }
  }

  return (
    <main className="desert-sky min-h-screen overflow-hidden text-stone-950">
      {/* Animated floating sand particles */}
      <SandParticles />

      <section className="mx-auto grid min-h-screen max-w-7xl grid-cols-1 items-center gap-8 px-5 py-8 lg:grid-cols-[1fr_460px]">
        <div className="rise-in max-w-3xl">
          {/* Hero camel visualization — larger with bounce + ground shadow */}
          <div
            className="panel-card mb-8 flex h-36 items-end gap-3 overflow-hidden p-5 pb-0"
            aria-hidden="true"
          >
            <div className="flex w-full items-end gap-3 relative pb-4">
              <HeroCamel className="bg-red-500" height="h-16" delay={0} />
              <HeroCamel className="bg-blue-500" height="h-24" delay={120} />
              <HeroCamel className="bg-green-500" height="h-20" delay={240} />
              <HeroCamel className="bg-yellow-400" height="h-14" delay={360} />
              <HeroCamel className="bg-purple-500" height="h-22" delay={480} />
              {/* Ground / shadow line */}
              <div className="absolute bottom-0 left-0 right-0 h-[3px] rounded-full bg-gradient-to-r from-amber-900/0 via-amber-900/30 to-amber-900/0" />
            </div>
          </div>

          <p className="mono mb-3 inline-flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--note)] px-3 py-1 text-xs font-bold uppercase tracking-[0.18em] text-[var(--ink-soft)]">
            <span className="h-2 w-2 rounded-full bg-[var(--leaf)]" />
            đêm đua chung một màn hình
          </p>

          {/* Title with warm honey → purple gradient */}
          <h1
            className="max-w-3xl text-5xl font-extrabold leading-none tracking-tight sm:text-7xl lg:text-8xl"
            style={{
              background: 'linear-gradient(120deg, #c9852a 0%, #8a6a4d 45%, #6f5d8f 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
            }}
          >
            Đua Lạc Đà Sa Mạc
          </h1>

          <p className="mt-6 max-w-2xl text-xl leading-8 text-[var(--ink)]">
            Tung xúc xắc màu, tạo những chồng lạc đà bất ngờ và đặt cược giữa hỗn loạn.
            Người nói hay nhất chưa chắc là người giàu nhất khi cán đích.
          </p>

          {/* Improved feature cards with colored icon backgrounds */}
          <div className="mt-7 grid gap-3 sm:grid-cols-3">
            {[
              { label: '2-8 người chơi', icon: '🐪', bg: 'bg-[var(--note-2)]' },
              { label: '15-30 phút', icon: '⏱️', bg: 'bg-[var(--peach-tint)]' },
              { label: 'Chung một màn hình', icon: '📺', bg: 'bg-[var(--purple-tint)]' },
            ].map(({ label, icon, bg }) => (
              <div
                key={label}
                className="lift-card panel-card flex items-center gap-3 p-3.5 text-sm font-extrabold"
              >
                <span
                  className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl border border-[var(--line)] ${bg} text-lg`}
                  aria-hidden="true"
                >
                  {icon}
                </span>
                <span className="leading-tight">{label}</span>
              </div>
            ))}
          </div>

          <button
            className="btn-tonal mt-5 px-5 py-2.5 text-sm"
            style={{ background: 'var(--console)', color: 'var(--console-ink)', border: 'none' }}
            type="button"
            onClick={() => setShowRulesModal(true)}
          >
            Xem cách chơi
          </button>

          {/* Decorative desert horizon line */}
          <div className="my-6 flex items-center gap-3" aria-hidden="true">
            <div className="h-px flex-1 bg-gradient-to-r from-transparent via-amber-900/25 to-transparent" />
            <span className="text-lg opacity-60">🏜️</span>
            <div className="h-px flex-1 bg-gradient-to-r from-transparent via-amber-900/25 to-transparent" />
          </div>

          {/* Enhanced quick rules accordion */}
          <section className="panel-card overflow-hidden">
            <button
              className="flex w-full items-center justify-between px-5 py-4 text-left font-extrabold transition hover:bg-[var(--peach-tint)]"
              type="button"
              onClick={() => setShowHowToPlay((isOpen) => !isOpen)}
              aria-expanded={showHowToPlay}
            >
              <span className="flex items-center gap-2">
                <span className="text-lg" aria-hidden="true">📜</span>
                Luật chơi nhanh
              </span>
              <span
                className={`grid h-7 w-7 place-items-center rounded-full bg-[var(--console)] text-[var(--console-ink)] transition-transform duration-300 ${
                  showHowToPlay ? 'rotate-45' : ''
                }`}
                aria-hidden="true"
              >
                +
              </span>
            </button>
            <div
              className="grid transition-all duration-300 ease-in-out"
              style={{
                gridTemplateRows: showHowToPlay ? '1fr' : '0fr',
              }}
            >
              <div className="overflow-hidden">
                <div className="grid gap-3 border-t border-[var(--line)] px-5 py-4 text-sm font-semibold leading-6 text-[var(--ink-soft)]">
                  <p>Luân phiên tung xúc xắc, lấy vé cược chặng hoặc đặt cược chung cuộc bí mật.</p>
                  <p>Khi một lạc đà di chuyển, mọi lạc đà đứng phía trên nó sẽ đi theo.</p>
                  <p>Tính điểm cược chặng sau khi mọi xúc xắc đã dùng. Tính cược chung cuộc khi cuộc đua kết thúc.</p>
                  <button
                    className="btn-tonal justify-self-start px-4 py-2 text-sm"
                    style={{ background: 'var(--console)', color: 'var(--console-ink)', border: 'none' }}
                    type="button"
                    onClick={() => setShowRulesModal(true)}
                  >
                    Mở hướng dẫn đầy đủ
                  </button>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Premium form panel with gradient header and backdrop blur */}
        <form
          className="rise-in panel-card overflow-hidden"
          onSubmit={handleSubmit}
        >
          {/* Header strip */}
          <div className="border-b border-[var(--line)] bg-[var(--note)] px-5 py-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-2xl font-extrabold tracking-tight">Thiết lập người chơi</h2>
                <p className="mt-1 text-sm font-semibold text-[var(--ink-soft)]">
                  Mỗi tên phải khác nhau trước khi cuộc đua bắt đầu.
                </p>
              </div>
              <div className="mono flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--console)] text-sm font-bold text-[var(--console-ink)]">
                {playerCount}
              </div>
            </div>
          </div>

          <div className="px-5 pb-5">
            <section className="mb-4 mt-1 rounded-xl border border-[var(--line)] bg-[var(--panel-2)] p-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-extrabold">Phòng chơi online</p>
                  <p className="mt-1 text-xs font-semibold leading-5 text-[var(--ink-soft)]">
                    Chạy bằng máy chủ cục bộ. Gửi liên kết Cloudflare cho bạn cùng chơi chung một ván.
                  </p>
                </div>
                {multiplayerRoomId && (
                  <span className="mono rounded-lg bg-[var(--console)] px-2 py-1 text-xs font-bold text-[var(--console-ink)]">
                    {multiplayerRoomId}
                  </span>
                )}
              </div>

              {multiplayerRoomUrl ? (
                <div className="mt-3 grid gap-2">
                  <input
                    className="w-full rounded-lg border border-[var(--line)] bg-[var(--panel)] px-3 py-2 text-xs font-semibold text-[var(--ink-soft)]"
                    value={multiplayerRoomUrl}
                    readOnly
                    aria-label="Liên kết phòng chơi online"
                  />
                  <button
                    className="btn-tonal w-full px-3 py-2 text-sm"
                    style={{ background: 'var(--console)', color: 'var(--console-ink)', border: 'none' }}
                    type="button"
                    onClick={onCopyMultiplayerLink}
                  >
                    Sao chép liên kết phòng
                  </button>
                </div>
              ) : (
                <button
                  className="btn-tonal mt-3 w-full px-3 py-2 text-sm"
                  style={{ background: 'var(--console)', color: 'var(--console-ink)', border: 'none' }}
                  type="button"
                  onClick={onCreateMultiplayerRoom}
                >
                  Tạo phòng chơi online
                </button>
              )}
            </section>

            {hasSavedGame && (
              <button
                className="btn-tonal mb-4 mt-1 w-full px-4 py-3.5 text-base"
                style={{ background: 'var(--purple-deep)', color: '#fff', border: 'none' }}
                type="button"
                onClick={onContinueSavedGame}
                aria-label="Tiếp tục ván Đua Lạc Đà Sa Mạc đã lưu"
              >
                ↻ Tiếp tục ván đã lưu
              </button>
            )}

            <label className="block mono text-xs font-bold uppercase tracking-[0.16em] text-[var(--ink-soft)]">
              Số người chơi
            </label>
            <select
              className="mt-2 w-full rounded-xl border border-[var(--line)] bg-[var(--panel)] px-3 py-3 text-base font-black outline-none focus:ring-4 focus:ring-[var(--purple)]"
              value={playerCount}
              onChange={(event) => setPlayerCount(Number(event.target.value))}
            >
              {playerCountOptions.map((count) => (
                <option key={count} value={count}>
                  {count} người chơi
                </option>
              ))}
            </select>

            <label className="mt-4 block mono text-xs font-bold uppercase tracking-[0.16em] text-[var(--ink-soft)]">
              Độ dài đường đua
            </label>
            <select
              className="mt-2 w-full rounded-xl border border-[var(--line)] bg-[var(--panel)] px-3 py-3 text-base font-black outline-none focus:ring-4 focus:ring-[var(--purple)]"
              value={trackLength}
              onChange={(event) => setTrackLength(Number(event.target.value))}
            >
              {trackLengthOptions.map((length) => (
                <option key={length} value={length}>
                  {length} ô (đích tại ô {length})
                </option>
              ))}
            </select>

            {/* Improved player cards with color badges */}
            <div className="mt-5 grid gap-3">
              {Array.from({ length: playerCount }, (_, index) => {
                const name = playerNames[index].trim()
                const isDuplicate =
                  name.length > 0 &&
                  activeNames.findIndex(
                    (candidate) => candidate.toLowerCase() === name.toLowerCase(),
                  ) !== index
                const badgeColor = playerBadgeColors[index % playerBadgeColors.length]

                return (
                  <div key={index} className="note-card grid gap-2 p-3 transition-transform duration-200 hover:-translate-y-0.5">
                    <div className="flex items-center justify-between gap-3">
                      <span className="flex items-center gap-2 text-sm font-extrabold text-[var(--ink)]">
                        <span
                          className={`flex h-6 w-6 items-center justify-center rounded-lg ${badgeColor} text-[11px] font-black text-white shadow-sm`}
                        >
                          {index + 1}
                        </span>
                        Người chơi {index + 1}
                      </span>
                      <div className="flex rounded-lg border border-[var(--line)] bg-[var(--panel-2)] p-0.5 text-xs font-bold">
                        {(['human', 'ai'] as const).map((type) => (
                          <button
                            key={type}
                            className={`rounded-md px-3 py-1.5 capitalize transition-all duration-200 ${
                              playerTypes[index] === type
                                ? 'bg-[var(--console)] text-[var(--console-ink)] shadow-sm'
                                : 'text-[var(--ink-faint)] hover:text-[var(--ink)]'
                            }`}
                            type="button"
                            onClick={() => updatePlayerType(index, type)}
                            aria-pressed={playerTypes[index] === type}
                          >
                            {type === 'ai' ? 'Máy' : 'Người'}
                          </button>
                        ))}
                      </div>
                    </div>
                    <label className="grid gap-1">
                      <span className="sr-only">Tên người chơi {index + 1}</span>
                      <input
                        className={`rounded-xl border bg-[var(--panel)] px-3 py-3 text-base font-semibold outline-none transition-shadow duration-200 focus:ring-4 focus:ring-[var(--purple)] disabled:bg-[var(--note-2)] disabled:text-[var(--ink-soft)] ${
                          name.length === 0 || isDuplicate
                            ? 'border-[var(--coral-deep)]'
                            : 'border-[var(--line)]'
                        }`}
                        value={playerNames[index]}
                        onChange={(event) => updatePlayerName(index, event.target.value)}
                        maxLength={22}
                        disabled={playerTypes[index] === 'ai'}
                      />
                    </label>
                  </div>
                )
              })}
            </div>

            {(hasEmptyNames || hasDuplicateNames) && (
              <p className="mt-4 rounded-xl border-l-[3px] border-[var(--coral)] bg-[#f6e3dc] px-3 py-2 text-sm font-bold text-[var(--coral-deep)]">
                {hasEmptyNames
                  ? 'Vui lòng nhập tên cho mọi người chơi.'
                  : 'Vui lòng đặt tên người chơi không trùng nhau.'}
              </p>
            )}

            {/* Improved start button with gradient + emoji + ripple class */}
            <button
              className="btn-ripple btn-tonal mt-6 w-full px-4 py-3.5 text-base text-white"
              style={{
                background: canStart ? 'var(--leaf)' : 'var(--ink-faint)',
                color: '#fff',
                border: 'none',
              }}
              type="submit"
              disabled={!canStart}
              aria-label={hasSavedGame ? 'Bắt đầu ván mới và xác nhận ghi đè ván đã lưu' : 'Bắt đầu ván mới'}
            >
              <span className="flex items-center justify-center gap-2">
                <span aria-hidden="true">🏁</span>
                Bắt đầu ván mới
              </span>
            </button>
          </div>
        </form>
      </section>

      {/* Footer attribution bar */}
      <footer className="border-t border-[var(--line)] bg-[var(--note)]/40">
        <div className="mx-auto max-w-7xl px-5 py-4 text-center text-sm font-semibold text-[var(--ink-soft)]">
          Được tạo với <span className="text-red-500" aria-label="tình yêu">❤️</span> cho những đêm chơi game
        </div>
      </footer>

      <Modal
        title="Hướng dẫn nhanh"
        eyebrow="Cách chơi"
        isOpen={showRulesModal}
        onClose={() => setShowRulesModal(false)}
      >
        <HowToPlayGuide />
      </Modal>
    </main>
  )
}

/* ─── Sand Particles ─── */

function SandParticles() {
  const particles = useMemo(() => {
    return Array.from({ length: 18 }, (_, i) => ({
      id: i,
      left: `${(i * 37 + 11) % 100}%`,
      size: 2 + (i % 4),
      duration: 6 + (i % 5) * 2,
      delay: (i * 1.3) % 8,
      opacity: 0.15 + (i % 3) * 0.08,
    }))
  }, [])

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      {particles.map((p) => (
        <div
          key={p.id}
          className="sand-particle absolute rounded-full bg-amber-800"
          style={{
            left: p.left,
            width: p.size,
            height: p.size,
            opacity: p.opacity,
            animationDuration: `${p.duration}s`,
            animationDelay: `${p.delay}s`,
          }}
        />
      ))}
    </div>
  )
}

/* ─── Hero Camel ─── */

function HeroCamel({ className, height, delay }: { className: string; height: string; delay: number }) {
  return (
    <div
      className={`hero-camel-bounce relative w-24 rounded-t-full ${height} ${className}`}
      style={{ animationDelay: `${delay}ms` }}
    >
      <span className="absolute -right-5 top-3 h-10 w-10 rounded-full bg-inherit" />
      <span className="absolute -right-3 top-5 h-2 w-2 rounded-full bg-stone-950" />
      {/* Camel shadow on the ground */}
      <span className="absolute -bottom-2 left-1/2 h-[3px] w-[80%] -translate-x-1/2 rounded-full bg-stone-950/15 blur-[2px]" />
    </div>
  )
}
