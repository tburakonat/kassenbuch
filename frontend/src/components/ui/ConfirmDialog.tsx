import { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from './Button'
import { Sheet, type SheetHandle } from './Sheet'

interface ConfirmDialogProps {
  title: string
  body: string
  confirmLabel: string
  onConfirm: () => void
  /** Wird nach dem Ausfahren gerufen — egal ob bestaetigt, abgebrochen oder weggezogen. */
  onClose: () => void
}

/** Bestaetigung fuer destruktive Aktionen (Eintrag loeschen, Benutzer deaktivieren). */
export function ConfirmDialog({ title, body, confirmLabel, onConfirm, onClose }: ConfirmDialogProps) {
  const { t } = useTranslation()
  const sheet = useRef<SheetHandle>(null)

  return (
    <Sheet
      ref={sheet}
      title={title}
      onClose={onClose}
      footer={
        <div className="flex gap-3">
          <Button variant="secondary" fullWidth onClick={() => sheet.current?.close()}>
            {t('common.cancel')}
          </Button>
          <Button
            variant="danger"
            fullWidth
            onClick={() => {
              // Die Aktion laeuft, waehrend das Sheet ausfaehrt — die
              // Rueckmeldung kommt ueber den Toast.
              onConfirm()
              sheet.current?.close()
            }}
          >
            {confirmLabel}
          </Button>
        </div>
      }
    >
      <p className="text-sm leading-relaxed text-fg-muted">{body}</p>
    </Sheet>
  )
}
