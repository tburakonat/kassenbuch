import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { translateApiError } from '../api/errors'
import { RESET_LINK_TTL_HOURS, authApi } from '../auth/api'
import { Button } from '../components/ui/Button'
import { Field, TextInput } from '../components/ui/Field'
import { AUTH_CARD, AUTH_LINK, AuthShell } from '../layout/AuthShell'

export function ForgotPassword() {
  const { t } = useTranslation()
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [sent, setSent] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await authApi.forgotPassword(email)
      setSent(true)
    } catch (err) {
      // Die Antwort ist immer neutral — hier landen nur Netzfehler und die
      // Rate-Begrenzung, nie ein Hinweis darauf, ob das Konto existiert.
      setError(translateApiError(t, err))
    } finally {
      setSubmitting(false)
    }
  }

  if (sent) {
    return (
      <AuthShell subtitle={t('auth.forgotSubtitle')}>
        <div className={AUTH_CARD}>
          <p className="text-base font-semibold text-fg">{t('auth.forgotSentTitle')}</p>
          {/* Bewusst konditional formuliert: bestaetigt nicht, dass es das
              Konto gibt, spiegelt aber die getippte Adresse zurueck, damit
              ein Tippfehler auffaellt. */}
          <p className="text-sm leading-relaxed text-fg-muted">
            {t('auth.forgotSentBody', { email, hours: RESET_LINK_TTL_HOURS })}
          </p>
          <Button variant="secondary" fullWidth onClick={() => setSent(false)}>
            {t('auth.forgotSentRetry')}
          </Button>
          <Link to="/login" className={AUTH_LINK}>
            {t('auth.backToLogin')}
          </Link>
        </div>
      </AuthShell>
    )
  }

  return (
    <AuthShell subtitle={t('auth.forgotSubtitle')}>
      <form onSubmit={handleSubmit} className={AUTH_CARD}>
        <p className="text-sm leading-relaxed text-fg-muted">{t('auth.forgotIntro')}</p>

        <Field label={t('auth.emailLabel')} htmlFor="forgot-email">
          <TextInput
            id="forgot-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Field>

        {error && <p className="text-sm font-medium text-expense">{error}</p>}

        <Button type="submit" fullWidth disabled={submitting}>
          {submitting ? t('auth.forgotSubmitting') : t('auth.forgotSubmit')}
        </Button>

        <Link to="/login" className={AUTH_LINK}>
          {t('auth.backToLogin')}
        </Link>
      </form>
    </AuthShell>
  )
}
