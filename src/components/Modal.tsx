import type { ReactNode } from 'react'

interface ModalProps {
  title: string
  eyebrow?: string
  isOpen: boolean
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
}

export function Modal({ title, eyebrow, isOpen, onClose, children, footer }: ModalProps) {
  if (!isOpen) {
    return null
  }

  return (
    <>
      <style>{`
        @keyframes modalEnter {
          from {
            opacity: 0;
            transform: scale(0.88) translateY(16px);
          }
          to {
            opacity: 1;
            transform: scale(1) translateY(0);
          }
        }

        @keyframes overlayFadeIn {
          from { opacity: 0; }
          to   { opacity: 1; }
        }

        .fancy-scroll::-webkit-scrollbar {
          width: 6px;
        }
        .fancy-scroll::-webkit-scrollbar-track {
          background: transparent;
          margin: 8px 0;
        }
        .fancy-scroll::-webkit-scrollbar-thumb {
          background: rgba(120, 80, 30, 0.18);
          border-radius: 999px;
        }
        .fancy-scroll::-webkit-scrollbar-thumb:hover {
          background: rgba(120, 80, 30, 0.35);
        }
        .fancy-scroll {
          scrollbar-width: thin;
          scrollbar-color: rgba(120, 80, 30, 0.18) transparent;
        }
      `}</style>

      {/* Overlay — click outside to close */}
      <div
        className="fixed inset-0 z-50 grid place-items-center overflow-y-auto p-4"
        style={{ animation: 'overlayFadeIn 250ms ease-out both', background: 'rgba(58, 46, 40, 0.42)', backdropFilter: 'blur(6px)' }}
        onClick={onClose}
        role="presentation"
      >
        {/* Notebook page panel */}
        <section
          aria-modal="true"
          aria-labelledby="modal-title"
          className="panel-card w-full max-w-3xl overflow-hidden"
          style={{
            animation: 'modalEnter 300ms cubic-bezier(0.34, 1.4, 0.64, 1) both',
            boxShadow: '0 16px 40px rgba(58, 46, 40, 0.2), 0 32px 80px rgba(58, 46, 40, 0.28)',
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <header className="flex items-start justify-between gap-4 border-b border-[var(--line)] bg-[var(--note)] px-5 py-4">
            <div>
              {eyebrow && (
                <span className="mono mb-1.5 inline-block rounded-full border border-[var(--line)] bg-[var(--panel)] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--ink-soft)]">
                  {eyebrow}
                </span>
              )}
              <h2 id="modal-title" className="mt-1 text-2xl font-extrabold tracking-tight text-[var(--ink)]">{title}</h2>
            </div>

            {/* Circular close button */}
            <button
              className="group flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl border border-[var(--line)] bg-[var(--panel)] text-lg font-bold text-[var(--ink-soft)] shadow-sm transition-all duration-300 hover:rotate-90 hover:bg-[var(--peach-tint)] hover:text-[var(--ink)] active:scale-90"
              type="button"
              onClick={onClose}
              aria-label="Đóng"
            >
              ×
            </button>
          </header>

          {/* Content */}
          <div className="fancy-scroll max-h-[70vh] overflow-y-auto px-5 py-5">{children}</div>

          {/* Footer */}
          {footer && (
            <footer className="border-t border-[var(--line)] px-5 py-4">{footer}</footer>
          )}
        </section>
      </div>
    </>
  )
}
