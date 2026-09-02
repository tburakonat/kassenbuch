import { useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { IconButton } from './Button'
import { IconClose } from './icons'

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'

interface SheetProps {
  title: string
  onClose: () => void
  children: ReactNode
  /** Aktionsleiste am unteren Rand, bleibt beim Scrollen des Inhalts sichtbar. */
  footer?: ReactNode
}

/**
 * Von unten einfahrendes Bottom-Sheet — das mobile Gegenstueck zum Dialog.
 * Ab sm: zentriert es sich als klassischer Dialog, damit es auf dem Desktop
 * nicht am Fensterrand klebt.
 */
export function Sheet({ title, onClose, children, footer }: SheetProps) {
  const { t } = useTranslation()
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const panel = panelRef.current
    const previouslyFocused = document.activeElement as HTMLElement | null
    const bodyOverflow = document.body.style.overflow

    // Hintergrund darf nicht mitscrollen, solange das Sheet offen ist.
    document.body.style.overflow = 'hidden'
    // Nur uebernehmen, wenn der Inhalt nicht schon selbst fokussiert hat
    // (z. B. ein Feld mit autoFocus).
    if (panel && !panel.contains(document.activeElement)) {
      panel.focus()
    }

    return () => {
      document.body.style.overflow = bodyOverflow
      previouslyFocused?.focus()
    }
  }, [])

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.stopPropagation()
      onClose()
      return
    }

    if (event.key !== 'Tab') return

    // Fokus im Sheet halten, statt hinter das Overlay zu wandern.
    const focusable = [...(panelRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])]
    if (focusable.length === 0) return

    const first = focusable[0]
    const last = focusable[focusable.length - 1]

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-40 flex items-end justify-center sm:items-center sm:p-6" onKeyDown={handleKeyDown}>
      <div
        className="animate-overlay absolute inset-0 bg-overlay"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className="animate-sheet relative flex max-h-[90dvh] w-full max-w-xl flex-col rounded-t-3xl bg-surface outline-none sm:max-h-[85dvh] sm:rounded-3xl"
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-line pr-2 pl-5">
          {/* Griffleiste: rein visueller Hinweis, dass das Panel von unten kommt. */}
          <div className="pointer-events-none absolute inset-x-0 top-2 mx-auto h-1 w-10 rounded-full bg-line sm:hidden" />
          <h2 className="py-4 text-base font-semibold text-fg">{title}</h2>
          <IconButton label={t('common.close')} icon={<IconClose />} onClick={onClose} />
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5">{children}</div>

        {footer && <div className="shrink-0 border-t border-line px-5 py-4 pb-safe">{footer}</div>}
        {!footer && <div className="pb-safe" />}
      </div>
    </div>,
    document.body,
  )
}
