import { useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { translateApiError } from '../../api/errors'
import { Button } from '../../components/ui/Button'
import { Field, TextInput } from '../../components/ui/Field'
import { Sheet, type SheetHandle } from '../../components/ui/Sheet'
import { usersApi } from './api'
import type { ManagedUser } from './types'

const FORM_ID = 'edit-email-form'

interface EditEmailFormProps {
  user: ManagedUser
  onSaved: () => void
  /** Wird gerufen, wenn das Sheet fertig ausgefahren ist — dann darf unmountet werden. */
  onClose: () => void
}

/**
 * Korrigiert die E-Mail-Adresse einer Nutzerin.
 *
 * Der einzige Fall, den die Nutzerin nicht selbst loesen kann: bei einer
 * vertippten Adresse geht die Mail ins Leere, und weil "Passwort vergessen"
 * bewusst neutral antwortet, erfaehrt sie nicht einmal davon.
 */
export function EditEmailForm({ user, onSaved, onClose }: EditEmailFormProps) {
  const { t } = useTranslation()
  const sheet = useRef<SheetHandle>(null)
  const [email, setEmail] = useState(user.email)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await usersApi.update(user.id, { email })
      onSaved()
      sheet.current?.close()
    } catch (err) {
      // EMAIL_TAKEN und EMAIL_INVALID landen hier — das Sheet bleibt offen,
      // damit die Adresse korrigiert werden kann.
      setError(translateApiError(t, err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Sheet
      ref={sheet}
      title={t('users.editEmailTitle')}
      onClose={onClose}
      footer={
        <Button type="submit" form={FORM_ID} fullWidth disabled={submitting}>
          {submitting ? t('users.submitting') : t('users.editEmailSubmit')}
        </Button>
      }
    >
      <form id={FORM_ID} onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Field label={t('users.emailLabel')} htmlFor="edit-email">
          <TextInput
            id="edit-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Field>

        {/* Der Admin muss wissen, dass hier keine Mail rausgeht — sonst wartet
            die Nutzerin auf eine, die nie kommt. */}
        <p className="text-sm leading-relaxed text-fg-muted">{t('users.editEmailHint')}</p>

        {error && <p className="text-sm font-medium text-expense">{error}</p>}
      </form>
    </Sheet>
  )
}
