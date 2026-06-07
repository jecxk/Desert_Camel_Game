import { useEffect, useMemo, useState } from 'react'
import type { Camel, DiceRoll } from '../types/game'

const ROLL_DURATION_MS = 3000
const PREVIEW_INTERVAL_MS = 100

interface DiceRollModalProps {
  dice: Camel[]
  finalResult: DiceRoll
  onComplete: (result: DiceRoll) => void
  onClose: () => void
}

export function DiceRollModal({
  dice,
  finalResult,
  onComplete,
  onClose,
}: DiceRollModalProps) {
  const [displayedRoll, setDisplayedRoll] = useState<DiceRoll>(() => createPreviewRoll(dice))
  const [isRolling, setIsRolling] = useState(true)
  const camelById = useMemo(() => new Map(dice.map((camel) => [camel.id, camel])), [dice])
  const displayedCamel = camelById.get(displayedRoll.camelId)

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setDisplayedRoll(createPreviewRoll(dice))
    }, PREVIEW_INTERVAL_MS)
    const timeoutId = window.setTimeout(() => {
      window.clearInterval(intervalId)
      setDisplayedRoll(finalResult)
      setIsRolling(false)
      onComplete(finalResult)
    }, ROLL_DURATION_MS)

    return () => {
      window.clearInterval(intervalId)
      window.clearTimeout(timeoutId)
    }
  }, [dice, finalResult, onComplete])

  return (
    <div
      className="fixed inset-0 z-[70] grid place-items-center overflow-y-auto bg-stone-950/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dice-roll-title"
      aria-live="polite"
    >
      <section className="dice-roll-modal w-full max-w-xl overflow-hidden rounded-[2rem] border-2 border-amber-200/70 bg-[#fff4d7] shadow-[0_30px_100px_rgba(41,26,13,0.65)]">
        <header className="border-b border-stone-900/10 bg-gradient-to-r from-orange-600 to-amber-500 px-5 py-4 text-center text-white">
          <p className="text-xs font-black uppercase tracking-[0.28em] text-amber-100">
            Tháp xúc xắc
          </p>
          <h2 id="dice-roll-title" className="mt-1 text-2xl font-black sm:text-3xl">
            {isRolling ? 'Đang tung xúc xắc...' : 'Kết quả lượt tung'}
          </h2>
        </header>

        <div className="grid justify-items-center gap-5 px-5 py-7 sm:px-8 sm:py-9">
          <div
            className={`dice-result-card relative grid w-full max-w-sm justify-items-center overflow-hidden rounded-[2rem] border-2 border-stone-900/15 bg-white px-6 py-7 shadow-[0_14px_0_#d59a38,0_24px_50px_rgba(92,50,13,0.24)] ${
              isRolling ? 'dice-result-card-rolling' : 'dice-result-card-final'
            }`}
          >
            <div className="absolute inset-x-0 top-0 h-2 bg-gradient-to-r from-red-500 via-yellow-400 to-purple-600" />
            {displayedCamel && (
              <>
                <div className="grid min-h-36 place-items-center sm:min-h-44">
                  <img
                    className="h-32 w-32 object-contain drop-shadow-[0_10px_8px_rgba(68,36,10,0.25)] sm:h-40 sm:w-40"
                    src={getCharacterImage(displayedCamel)}
                    alt=""
                    draggable={false}
                  />
                </div>
                <p className="mt-2 text-center text-xl font-black text-stone-950 sm:text-2xl">
                  {displayedCamel.name}
                </p>
                <p className="mt-1 text-xs font-black uppercase tracking-[0.18em] text-stone-500">
                  {displayedCamel.kind === 'donkey' ? 'Lừa đi ngược' : 'Lạc đà đua'}
                </p>
              </>
            )}

            <div className="mt-5 flex items-center gap-3">
              <span className="text-sm font-black uppercase tracking-[0.16em] text-stone-600">
                Di chuyển
              </span>
              <span className="grid h-20 w-20 place-items-center rounded-2xl border-2 border-orange-800/20 bg-amber-200 text-5xl font-black text-orange-950 shadow-inner sm:h-24 sm:w-24 sm:text-6xl">
                {displayedRoll.value}
              </span>
              <span className="text-sm font-black uppercase tracking-[0.16em] text-stone-600">
                ô
              </span>
            </div>
          </div>

          <div className="text-center">
            <p className="font-black text-stone-800">
              {isRolling ? 'Xúc xắc đang xoay trong tháp' : 'Kết quả đã được áp dụng vào đường đua'}
            </p>
            <p className="mt-1 text-sm font-semibold text-stone-600">
              {isRolling ? 'Vui lòng chờ 3 giây...' : 'Nhấn tiếp tục để trở lại bàn chơi.'}
            </p>
          </div>

          <button
            className="rounded-xl bg-stone-950 px-8 py-3 text-sm font-black text-amber-100 shadow-[0_5px_0_#92400e] transition hover:-translate-y-0.5 hover:bg-stone-800 active:translate-y-0.5 active:shadow-none disabled:cursor-not-allowed disabled:opacity-40"
            type="button"
            disabled={isRolling}
            onClick={onClose}
          >
            Tiếp tục
          </button>
        </div>
      </section>
    </div>
  )
}

function createPreviewRoll(dice: Camel[]): DiceRoll {
  return {
    camelId: dice[Math.floor(Math.random() * dice.length)].id,
    value: Math.floor(Math.random() * 3) + 1,
  }
}

function getCharacterImage(camel: Camel): string {
  if (camel.kind === 'donkey') {
    return camel.id === 'donkey-black' ? '/donkey_black.png' : '/donkey_white.png'
  }

  return `/horse_${camel.id}.png`
}
