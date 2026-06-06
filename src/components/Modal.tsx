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
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-stone-950/70 p-4">
      <section className="w-full max-w-3xl rounded-2xl border border-stone-900 bg-[#fff4d7] shadow-[0_24px_80px_rgba(41,26,13,0.45)]">
        <header className="flex items-start justify-between gap-4 border-b border-stone-900/15 px-5 py-4">
          <div>
            {eyebrow && (
              <p className="text-xs font-black uppercase tracking-[0.2em] text-orange-800">
                {eyebrow}
              </p>
            )}
            <h2 className="mt-1 text-2xl font-black text-stone-950">{title}</h2>
          </div>
          <button
            className="rounded-full border border-stone-900/20 bg-white px-3 py-1.5 text-sm font-black text-stone-800 shadow-sm transition hover:bg-amber-100"
            type="button"
            onClick={onClose}
          >
            Đóng
          </button>
        </header>
        <div className="max-h-[70vh] overflow-y-auto px-5 py-5">{children}</div>
        {footer && <footer className="border-t border-stone-900/15 px-5 py-4">{footer}</footer>}
      </section>
    </div>
  )
}
