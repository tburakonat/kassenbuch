import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { translateApiError } from '../../api/errors'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Field, TextInput } from '../../components/ui/Field'
import { usersApi } from './api'

export function ChangePasswordForm({ onSuccess }: { onSuccess: () => void }) {
  const { t } = useTranslation()
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await usersApi.changeOwnPassword({ currentPassword, newPassword })
      setCurrentPassword('')
      setNewPassword('')
      setDone(true)
    } catch (err) {
      setError(translateApiError(t, err))
    } finally {
      setSubmitting(false)
    }
  }

  // Der Wechsel entwertet serverseitig alle Sessions, auch die eigene.
  // Deshalb hier eine Meldung mit eigenem Knopf statt eines Toasts: ein Toast
  // wuerde beim Abmelden sofort mit-unmounten und nie gelesen werden.
  if (done) {
    return (
      <Card title={t('users.changePasswordTitle')}>
        <div className="flex flex-col gap-4">
          <p className="text-sm leading-relaxed text-fg-muted">{t('users.passwordChanged')}</p>
          <Button fullWidth onClick={onSuccess}>
            {t('auth.toLogin')}
          </Button>
        </div>
      </Card>
    )
  }

  return (
    <Card title={t('users.changePasswordTitle')}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Field label={t('users.currentPasswordLabel')} htmlFor="current-password">
          <TextInput
            id="current-password"
            type="password"
            required
            autoComplete="current-password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
          />
        </Field>

        <Field label={t('users.newPasswordLabel')} htmlFor="new-password">
          <TextInput
            id="new-password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
        </Field>

        {error && <p className="text-sm font-medium text-expense">{error}</p>}

        <Button type="submit" fullWidth disabled={submitting}>
          {submitting ? t('users.submitting') : t('users.changePasswordSubmit')}
        </Button>
      </form>
    </Card>
  )
}
