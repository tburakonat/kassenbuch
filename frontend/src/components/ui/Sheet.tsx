import { useCallback, useEffect, useImperativeHandle, useRef, useState, type ReactNode, type Ref } from 'react'
import { useTranslation } from 'react-i18next'
import { Drawer } from 'vaul'
import { IconButton } from './Button'
import { IconClose } from './icons'

/** Entspricht Vauls TRANSITIONS.DURATION von 0,5 s (siehe vaul/style.css). */
const CLOSE_ANIMATION_MS = 500

export interface SheetHandle {
  /**
   * Faehrt das Sheet aus und meldet dem Aufrufer erst danach `onClose`.
   * Inhalte muessen hierueber schliessen und nicht direkt `onClose` rufen,
   * sonst haengt die Komponente aus dem Baum, bevor die Animation lief.
   */
  close: () => void
}

interface SheetProps {
  ref?: Ref<SheetHandle>
  title: string
  /** Wird gerufen, wenn das Sheet fertig ausgefahren ist — dann darf der Aufrufer unmounten. */
  onClose: () => void
  children: ReactNode
  /** Aktionsleiste am unteren Rand, bleibt beim Scrollen des Inhalts sichtbar. */
  footer?: ReactNode
}

/**
 * Von unten einfahrendes Bottom-Sheet auf Basis von Vaul (Radix Dialog).
 *
 * Vaul bringt das mit, was hier vorher fehlte bzw. handgebaut war: Wegziehen
 * nach unten inklusive der Entscheidung, ob eine Fingerbewegung den Inhalt
 * scrollt oder das Sheet schliesst, Fokus-Falle, Escape, Scroll-Sperre fuer
 * die Seite dahinter und das Hochschieben ueber die Tastatur
 * (`repositionInputs`).
 */
export function Sheet({ ref, title, onClose, children, footer }: SheetProps) {
  const { t } = useTranslation()

  // Die Aufrufer rendern das Sheet bedingt (`{open && <Sheet/>}`). Vaul braucht
  // fuer die Einfahr-Animation aber einen Wechsel von false auf true, und beim
  // Schliessen muss die Komponente bis zum Ende der Ausfahr-Animation montiert
  // bleiben — deshalb liegt der offen/zu-Zustand hier drin und der Aufrufer
  // wird erst danach informiert.
  const [open, setOpen] = useState(false)
  const contentRef = useRef<HTMLDivElement>(null)
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Der Zustandswechsel nach dem Mounten ist hier der Zweck, nicht ein
  // Versehen: ohne ihn gibt es keinen false->true-Uebergang und damit keine
  // Einfahr-Animation.
  // oxlint-disable-next-line react/set-state-in-effect
  useEffect(() => setOpen(true), [])

  useEffect(() => () => {
    if (closeTimer.current) clearTimeout(closeTimer.current)
  }, [])

  /**
   * Einziger Schliessweg — sowohl fuer unsere Knoepfe als auch fuer Vaul selbst
   * (Wegziehen, Escape, Klick aufs Overlay), das darueber via `onOpenChange`
   * hereinkommt.
   *
   * Der Timer ersetzt Vauls `onAnimationEnd`: das feuert nur, wenn Vaul den
   * Zustand selbst aendert, nicht wenn wir das kontrollierte `open`-Prop
   * umstellen — ueber diesen Callback blieben per Knopf geschlossene Sheets
   * montiert und liessen sich nicht wieder oeffnen.
   */
  const requestClose = useCallback(() => {
    if (closeTimer.current) return
    setOpen(false)
    closeTimer.current = setTimeout(onClose, CLOSE_ANIMATION_MS)
  }, [onClose])

  useImperativeHandle(ref, () => ({ close: requestClose }), [requestClose])

  return (
    <Drawer.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) requestClose()
      }}
      repositionInputs
    >
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-40 bg-overlay" />

        {/* Der Hintergrund muss auf diesem Element sitzen: Vaul zieht ihn ueber
            ein ::after unter das Sheet weiter, sonst klafft beim Ueberziehen
            eine Luecke. */}
        <Drawer.Content
          ref={contentRef}
          tabIndex={-1}
          aria-describedby={undefined}
          onOpenAutoFocus={(event) => {
            // Radix wuerde das erste Feld fokussieren, wodurch iOS sofort die
            // Tastatur aufzieht. Den Fokus stattdessen auf das Sheet selbst
            // legen: keine Tastatur, aber die Fokus-Falle hat einen Anker
            // innerhalb des Dialogs und Tab landet in den Feldern.
            event.preventDefault()
            contentRef.current?.focus()
          }}
          className="fixed inset-x-0 bottom-0 z-40 mx-auto flex max-h-[92%] w-full max-w-xl flex-col rounded-t-3xl bg-surface outline-none"
        >
          {/* Die ! sind noetig, weil Vaul sein Stylesheet erst zur Laufzeit an
              den head haengt und [data-vaul-handle] sonst mit gleicher
              Spezifitaet gewinnt. Gedeckte Textfarbe statt --line: die
              Linienfarbe ist im Dark Mode zu dicht am Untergrund. */}
          <Drawer.Handle className="mt-3 mb-1 !bg-fg-muted !opacity-40" />

          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-line pr-2 pl-5">
            <Drawer.Title className="py-3 text-base font-semibold text-fg">{title}</Drawer.Title>
            <IconButton label={t('common.close')} icon={<IconClose />} onClick={requestClose} />
          </div>

          <div className="flex-1 overflow-x-hidden overflow-y-auto px-5 py-5">{children}</div>

          {footer && <div className="shrink-0 border-t border-line px-5 py-4 pb-safe">{footer}</div>}
          {!footer && <div className="pb-safe" />}
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  )
}
