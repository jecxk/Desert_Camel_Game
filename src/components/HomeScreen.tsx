import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { HowToPlayGuide } from './HowToPlayGuide'
import { Modal } from './Modal'
import type { PlayerSetup } from '../types/game'

interface HomeScreenProps {
  hasSavedGame: boolean
  onContinueSavedGame: () => void
  onStartGame: (players: PlayerSetup[], finishLine: number) => void
}

const trackLengthOptions = [10, 12, 14, 16, 18, 20, 24]

const playerCountOptions = Array.from({ length: 7 }, (_, index) => index + 2)
const defaultBotNames = ['Máy Omar', 'Máy Lina', 'Máy Cát', 'Máy Gió', 'Máy Nắng', 'Máy Mira']

export function HomeScreen({ hasSavedGame, onContinueSavedGame, onStartGame }: HomeScreenProps) {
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
      <section className="mx-auto grid min-h-screen max-w-7xl grid-cols-1 items-center gap-8 px-5 py-8 lg:grid-cols-[1fr_460px]">
        <div className="rise-in max-w-3xl">
          <div
            className="mb-8 flex h-28 items-end gap-2 rounded-[2rem] border border-amber-900/10 bg-[#f9dca0]/85 p-5 shadow-[inset_0_2px_8px_rgba(146,64,14,0.18),0_14px_30px_rgba(120,70,20,0.18)] backdrop-blur-sm"
            aria-hidden="true"
          >
            <HeroCamel className="bg-red-500" height="h-14" />
            <HeroCamel className="bg-blue-500" height="h-20" />
            <HeroCamel className="bg-green-500" height="h-16" />
            <HeroCamel className="bg-yellow-400" height="h-12" />
            <HeroCamel className="bg-purple-500" height="h-18" />
          </div>
          <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-orange-900/10 px-3 py-1 text-sm font-black uppercase tracking-[0.24em] text-orange-900">
            <span className="h-2 w-2 rounded-full bg-orange-600" />
            Đêm đua chung một màn hình
          </p>
          <h1 className="max-w-3xl text-5xl font-black leading-none text-stone-950 drop-shadow-[0_2px_0_rgba(255,247,214,0.6)] sm:text-7xl lg:text-8xl">
            Đua Lạc Đà Sa Mạc
          </h1>
          <p className="mt-6 max-w-2xl text-xl leading-8 text-stone-800">
            Tung xúc xắc màu, tạo những chồng lạc đà bất ngờ và đặt cược giữa hỗn loạn.
            Người nói hay nhất chưa chắc là người giàu nhất khi cán đích.
          </p>

          <div className="mt-7 grid gap-3 sm:grid-cols-3">
            {[
              { label: '2-8 người chơi', icon: '🐪' },
              { label: '15-30 phút', icon: '⏱️' },
              { label: 'Chung một màn hình', icon: '📺' },
            ].map(({ label, icon }) => (
              <div
                key={label}
                className="lift-card flex items-center gap-3 rounded-xl border border-amber-900/10 bg-[#fff4d7] p-4 font-black shadow-md"
              >
                <span className="text-xl" aria-hidden="true">
                  {icon}
                </span>
                {label}
              </div>
            ))}
          </div>

          <button
            className="mt-5 rounded-full bg-stone-950 px-5 py-3 text-sm font-black text-amber-100 shadow-[0_6px_0_#92400e] transition hover:-translate-y-0.5 hover:bg-stone-800 active:translate-y-0.5 active:shadow-none"
            type="button"
            onClick={() => setShowRulesModal(true)}
          >
            Xem cách chơi
          </button>

          <section className="mt-6 overflow-hidden rounded-2xl border border-stone-900/20 bg-[#fff4d7] shadow-lg">
            <button
              className="flex w-full items-center justify-between px-5 py-4 text-left font-black transition hover:bg-amber-100/50"
              type="button"
              onClick={() => setShowHowToPlay((isOpen) => !isOpen)}
              aria-expanded={showHowToPlay}
            >
              <span>Luật chơi nhanh</span>
              <span
                className={`grid h-7 w-7 place-items-center rounded-full bg-stone-950 text-amber-100 transition-transform ${
                  showHowToPlay ? 'rotate-45' : ''
                }`}
                aria-hidden="true"
              >
                +
              </span>
            </button>
            {showHowToPlay && (
              <div className="grid gap-3 border-t border-stone-900/15 px-5 py-4 text-sm font-semibold leading-6 text-stone-700">
                <p>Luân phiên tung xúc xắc, lấy vé cược chặng hoặc đặt cược chung cuộc bí mật.</p>
                <p>Khi một lạc đà di chuyển, mọi lạc đà đứng phía trên nó sẽ đi theo.</p>
                <p>Tính điểm cược chặng sau khi mọi xúc xắc đã dùng. Tính cược chung cuộc khi cuộc đua kết thúc.</p>
                <button
                  className="justify-self-start rounded-full bg-stone-950 px-4 py-2 text-sm font-black text-amber-100 transition hover:bg-stone-800"
                  type="button"
                  onClick={() => setShowRulesModal(true)}
                >
                  Mở hướng dẫn đầy đủ
                </button>
              </div>
            )}
          </section>
        </div>

        <form
          className="rise-in rounded-2xl border border-stone-900/20 bg-[#fff4d7] p-5 shadow-[0_24px_60px_rgba(75,46,18,0.25)]"
          onSubmit={handleSubmit}
        >
          <div className="mb-5 flex items-start justify-between gap-4">
            <div>
              <h2 className="text-2xl font-black">Thiết lập người chơi</h2>
              <p className="mt-1 text-sm font-semibold text-stone-700">
                Mỗi tên phải khác nhau trước khi cuộc đua bắt đầu.
              </p>
            </div>
            <div className="rounded-full bg-stone-900 px-4 py-2 text-sm font-black text-amber-100">
              {playerCount}
            </div>
          </div>

          {hasSavedGame && (
            <button
              className="mb-4 w-full rounded-xl bg-blue-700 px-4 py-4 text-lg font-black text-white shadow-[0_8px_0_#1e3a8a] transition hover:-translate-y-0.5 hover:bg-blue-600 active:translate-y-1 active:shadow-none"
              type="button"
              onClick={onContinueSavedGame}
              aria-label="Tiếp tục ván Đua Lạc Đà Sa Mạc đã lưu"
            >
              Tiếp tục ván đã lưu
            </button>
          )}

          <label className="block text-sm font-black uppercase tracking-[0.18em] text-stone-700">
            Số người chơi
          </label>
          <select
            className="mt-2 w-full rounded-xl border border-stone-900/20 bg-white px-3 py-3 text-base font-black outline-none focus:ring-4 focus:ring-orange-300"
            value={playerCount}
            onChange={(event) => setPlayerCount(Number(event.target.value))}
          >
            {playerCountOptions.map((count) => (
              <option key={count} value={count}>
                {count} người chơi
              </option>
            ))}
          </select>

          <label className="mt-4 block text-sm font-black uppercase tracking-[0.18em] text-stone-700">
            Độ dài đường đua
          </label>
          <select
            className="mt-2 w-full rounded-xl border border-stone-900/20 bg-white px-3 py-3 text-base font-black outline-none focus:ring-4 focus:ring-orange-300"
            value={trackLength}
            onChange={(event) => setTrackLength(Number(event.target.value))}
          >
            {trackLengthOptions.map((length) => (
              <option key={length} value={length}>
                {length} ô (đích tại ô {length})
              </option>
            ))}
          </select>

          <div className="mt-5 grid gap-3">
            {Array.from({ length: playerCount }, (_, index) => {
              const name = playerNames[index].trim()
              const isDuplicate =
                name.length > 0 &&
                activeNames.findIndex(
                  (candidate) => candidate.toLowerCase() === name.toLowerCase(),
                ) !== index

              return (
                <div key={index} className="grid gap-2 rounded-2xl bg-white/60 p-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-black text-stone-700">Người chơi {index + 1}</span>
                    <div className="flex rounded-full bg-stone-100 p-1 text-xs font-black">
                      {(['human', 'ai'] as const).map((type) => (
                        <button
                          key={type}
                          className={`rounded-full px-3 py-1 capitalize ${
                            playerTypes[index] === type
                              ? 'bg-stone-950 text-amber-100'
                              : 'text-stone-700'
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
                      className={`rounded-xl border bg-white px-3 py-3 text-base font-semibold outline-none focus:ring-4 focus:ring-orange-300 disabled:bg-amber-50 disabled:text-stone-700 ${
                        name.length === 0 || isDuplicate
                          ? 'border-red-500'
                          : 'border-stone-900/20'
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
            <p className="mt-4 rounded-xl bg-red-100 px-3 py-2 text-sm font-black text-red-900">
              {hasEmptyNames
                ? 'Vui lòng nhập tên cho mọi người chơi.'
                : 'Vui lòng đặt tên người chơi không trùng nhau.'}
            </p>
          )}

          <button
            className="mt-6 w-full rounded-xl bg-emerald-600 px-4 py-4 text-lg font-black text-white shadow-[0_8px_0_#14532d] transition hover:-translate-y-0.5 hover:bg-emerald-500 active:translate-y-1 active:shadow-none disabled:cursor-not-allowed disabled:opacity-45"
            type="submit"
            disabled={!canStart}
            aria-label={hasSavedGame ? 'Bắt đầu ván mới và xác nhận ghi đè ván đã lưu' : 'Bắt đầu ván mới'}
          >
            Bắt đầu ván mới
          </button>
        </form>
      </section>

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

function HeroCamel({ className, height }: { className: string; height: string }) {
  return (
    <div className={`relative w-20 rounded-t-full ${height} ${className}`}>
      <span className="absolute -right-4 top-3 h-8 w-8 rounded-full bg-inherit" />
      <span className="absolute -right-2 top-5 h-1.5 w-1.5 rounded-full bg-stone-950" />
    </div>
  )
}
