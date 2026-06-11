import { useEffect, useMemo, useState } from 'react'
import type { Camel, CamelId, DiceRoll } from '../types/game'

const ROLL_DURATION_MS = 3000
const PREVIEW_INTERVAL_MS = 100

/** Maps camel id → hex color for glow / tint effects */
const CAMEL_HEX_COLORS: Record<CamelId, string> = {
  red: '#ef4444',
  blue: '#3b82f6',
  green: '#22c55e',
  yellow: '#facc15',
  purple: '#a855f7',
  'donkey-black': '#44403c',
  'donkey-white': '#d6d3d1',
}

/** Dice-dot emoji for values 1-3 */
const DICE_DOTS: Record<number, string> = { 1: '⚀', 2: '⚁', 3: '⚂' }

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
  /* Track mount so the progress bar transition triggers after first paint */
  const [mounted, setMounted] = useState(false)
  const camelById = useMemo(() => new Map(dice.map((camel) => [camel.id, camel])), [dice])
  const displayedCamel = camelById.get(displayedRoll.camelId)

  const camelHex = displayedCamel ? CAMEL_HEX_COLORS[displayedCamel.id] : '#d97706'

  useEffect(() => {
    // Trigger mounted on next frame so width transition fires
    const raf = requestAnimationFrame(() => setMounted(true))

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
      cancelAnimationFrame(raf)
      window.clearInterval(intervalId)
      window.clearTimeout(timeoutId)
    }
  }, [dice, finalResult, onComplete])

  return (
    <div
      className="fixed inset-0 z-[70] grid place-items-center overflow-y-auto p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dice-roll-title"
      aria-live="polite"
      style={{
        background: `radial-gradient(circle at 50% 40%, ${camelHex}22 0%, transparent 60%), rgba(12, 10, 9, 0.82)`,
      }}
    >
      <section className="dice-roll-modal panel-card w-full max-w-xl overflow-hidden rounded-3xl">
        {/* ── 8. Header ─────────────────────────────── */}
        <header
          className="relative overflow-hidden border-b border-[var(--line)] px-5 py-4 text-center text-[var(--console-ink)]"
          style={{
            background: isRolling
              ? undefined
              : 'linear-gradient(135deg, #463a33, #3a302c)',
          }}
        >
          {/* Animated shifting gradient when rolling */}
          {isRolling && (
            <div
              className="absolute inset-0"
              style={{
                background: 'linear-gradient(270deg, #c9852a, #8a6a4d, #6f5d8f, #c9852a)',
                backgroundSize: '300% 100%',
                animation: 'dice-header-flow 3s linear infinite',
              }}
            />
          )}
          {/* Celebratory shimmer when landed */}
          {!isRolling && (
            <div
              className="absolute inset-0 opacity-30"
              style={{
                background: 'linear-gradient(110deg, transparent 30%, #fff 50%, transparent 70%)',
                backgroundSize: '200% 100%',
                animation: 'dice-header-shimmer 1.5s ease-in-out',
              }}
            />
          )}
          <p className="relative text-xs font-black uppercase tracking-[0.28em] text-amber-100">
            Tháp xúc xắc
          </p>
          <h2 id="dice-roll-title" className="relative mt-1 text-2xl font-black sm:text-3xl">
            {isRolling ? (
              <>Đang tung xúc xắc<AnimatedDots /></>
            ) : (
              <span className="inline-flex items-center gap-2">
                <span className="text-emerald-300">✓</span> Kết quả lượt tung
              </span>
            )}
          </h2>
        </header>

        <div className="grid justify-items-center gap-5 px-5 py-7 sm:px-8 sm:py-9">
          {/* ── Result card ─────────────────────────────────── */}
          <div
            className={`dice-result-card relative grid w-full max-w-sm justify-items-center overflow-hidden rounded-3xl border border-[var(--line)] bg-[var(--panel)] px-6 py-7 shadow-[0_8px_0_rgba(201,133,42,0.4),0_18px_40px_rgba(92,50,13,0.18)] ${
              isRolling ? 'dice-result-card-rolling' : 'dice-result-card-final'
            }`}
          >
            {/* Warm top stripe */}
            <div className="absolute inset-x-0 top-0 h-1.5" style={{ background: 'linear-gradient(90deg, var(--honey), var(--peach), var(--purple))' }} />

            {/* ── 4. Sparkle effects on result landing ──────── */}
            {!isRolling && (
              <>
                <span className="absolute left-3 top-4 animate-bounce text-xl" style={{ animationDelay: '0ms', animationDuration: '1.2s' }}>✨</span>
                <span className="absolute right-4 top-6 animate-bounce text-lg" style={{ animationDelay: '200ms', animationDuration: '1s' }}>✨</span>
                <span className="absolute bottom-14 left-5 animate-bounce text-base" style={{ animationDelay: '400ms', animationDuration: '1.4s' }}>✨</span>
                <span className="absolute bottom-10 right-3 animate-bounce text-xl" style={{ animationDelay: '100ms', animationDuration: '1.1s' }}>✨</span>
                <span className="absolute left-1/2 top-2 animate-bounce text-sm" style={{ animationDelay: '300ms', animationDuration: '1.3s' }}>⭐</span>
              </>
            )}

            {displayedCamel && (
              <>
                {/* ── 3. Circular coloured backdrop with glow ── */}
                <div className="grid min-h-36 place-items-center sm:min-h-44">
                  <div className="relative">
                    {/* Glow ring */}
                    <div
                      className="absolute inset-0 rounded-full blur-xl"
                      style={{
                        background: `${camelHex}40`,
                        transform: 'scale(1.5)',
                      }}
                    />
                    {/* Solid circle behind camel */}
                    <div
                      className="relative grid h-36 w-36 place-items-center rounded-full border-4 sm:h-44 sm:w-44"
                      style={{
                        background: `radial-gradient(circle, ${camelHex}18 0%, ${camelHex}08 70%, transparent 100%)`,
                        borderColor: `${camelHex}30`,
                        boxShadow: `0 0 30px ${camelHex}20, inset 0 0 20px ${camelHex}10`,
                      }}
                    >
                      <img
                        className="h-28 w-28 object-contain drop-shadow-[0_10px_8px_rgba(68,36,10,0.25)] sm:h-36 sm:w-36"
                        src={getCharacterImage(displayedCamel)}
                        alt=""
                        draggable={false}
                      />
                    </div>
                  </div>
                </div>
                <p className="mt-2 text-center text-xl font-black text-stone-950 sm:text-2xl">
                  {displayedCamel.name}
                </p>
                <p className="mt-1 text-xs font-black uppercase tracking-[0.18em] text-stone-500">
                  {displayedCamel.kind === 'donkey' ? 'Lừa đi ngược' : 'Lạc đà đua'}
                </p>
              </>
            )}

            {/* ── 2. Improved dice value display ───────────── */}
            <div className="mt-5 flex items-center gap-3">
              <span className="text-sm font-black uppercase tracking-[0.16em] text-stone-600">
                Di chuyển
              </span>
              <div className="relative" style={{ perspective: '400px' }}>
                <span
                  className="mono grid h-24 w-24 place-items-center rounded-2xl border-[3px] bg-[var(--note)] text-5xl font-bold text-[var(--ink)] sm:h-28 sm:w-28 sm:text-6xl"
                  style={{
                    borderColor: `${camelHex}40`,
                    boxShadow: `inset 0 4px 8px rgba(0,0,0,0.08), 0 6px 0 ${camelHex}30, 0 10px 20px rgba(0,0,0,0.08)`,
                    transform: 'rotateX(4deg) rotateY(-2deg)',
                    transition: 'transform 200ms ease',
                  }}
                >
                  <span className="flex flex-col items-center gap-0.5">
                    <span
                      style={{
                        transition: 'transform 120ms ease',
                        transform: isRolling ? 'scale(1.1)' : 'scale(1)',
                      }}
                    >
                      {displayedRoll.value}
                    </span>
                    <span className="text-lg leading-none opacity-60">
                      {DICE_DOTS[displayedRoll.value] ?? ''}
                    </span>
                  </span>
                </span>
              </div>
              <span className="text-sm font-black uppercase tracking-[0.16em] text-stone-600">
                ô
              </span>
            </div>

            {/* ── 1. Countdown progress bar ────────────────── */}
            <div className="mt-5 h-1.5 w-full overflow-hidden rounded-full bg-stone-200">
              <div
                className="h-full rounded-full"
                style={{
                  width: mounted && isRolling ? '0%' : '100%',
                  transition: mounted && isRolling ? `width ${ROLL_DURATION_MS}ms linear` : 'none',
                  background: isRolling
                    ? 'linear-gradient(90deg, #f97316, #eab308)'
                    : 'linear-gradient(90deg, #10b981, #34d399)',
                }}
              />
            </div>
          </div>

          {/* ── 6. Rolling status indicator ─────────────────── */}
          <div className="text-center">
            <p className="inline-flex items-center gap-2 font-black text-stone-800">
              {isRolling ? (
                <>
                  <span className="inline-block h-2 w-2 animate-ping rounded-full bg-orange-500" />
                  Xúc xắc đang xoay trong tháp
                </>
              ) : (
                <>
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-xs font-black text-white">✓</span>
                  Kết quả đã được áp dụng vào đường đua
                </>
              )}
            </p>
            <p className="mt-1 text-sm font-semibold text-stone-600">
              {isRolling ? (
                <>Vui lòng chờ 3 giây<AnimatedDots /></>
              ) : (
                'Nhấn tiếp tục để trở lại bàn chơi.'
              )}
            </p>
          </div>

          {/* ── 5. Improved continue button ─────────────────── */}
          <button
            className="btn-tonal group relative px-10 py-3 text-sm text-white"
            type="button"
            disabled={isRolling}
            onClick={onClose}
            style={{
              background: isRolling ? 'var(--ink-faint)' : 'var(--leaf)',
              color: '#fff',
              border: 'none',
            }}
          >
            {/* Pulsing glow behind button when enabled */}
            {!isRolling && (
              <span
                className="absolute inset-0 -z-10 rounded-xl opacity-50"
                style={{
                  background: 'var(--leaf)',
                  filter: 'blur(12px)',
                  animation: 'dice-btn-pulse 1.6s ease-in-out infinite',
                }}
              />
            )}
            <span className="inline-flex items-center gap-2">
              Tiếp tục
              <span
                className="inline-block transition-transform duration-200 group-hover:translate-x-1 group-disabled:translate-x-0"
                aria-hidden="true"
              >
                ›
              </span>
            </span>
          </button>
        </div>
      </section>

      {/* Inline keyframes for custom animations */}
      <style>{`
        @keyframes dice-header-flow {
          0% { background-position: 0% 50%; }
          100% { background-position: 100% 50%; }
        }
        @keyframes dice-header-shimmer {
          0% { background-position: 200% 0; }
          100% { background-position: -100% 0; }
        }
        @keyframes dice-btn-pulse {
          0%, 100% { opacity: 0.35; transform: scale(1); }
          50% { opacity: 0.6; transform: scale(1.06); }
        }
        @keyframes dice-dots-blink {
          0%       { content: ''; }
          25%      { content: '.'; }
          50%      { content: '..'; }
          75%      { content: '...'; }
          100%     { content: ''; }
        }
      `}</style>
    </div>
  )
}

/* ── Animated dots component ─────────────────────────── */
function AnimatedDots() {
  const [dotCount, setDotCount] = useState(0)
  useEffect(() => {
    const id = window.setInterval(() => {
      setDotCount((c) => (c + 1) % 4)
    }, 400)
    return () => window.clearInterval(id)
  }, [])
  // Use a fixed-width wrapper so layout doesn't shift
  return <span className="inline-block w-[1.2em] text-left">{'.'.repeat(dotCount)}</span>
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
