import { useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ApiError } from '../api/client'
import { translateApiError } from '../api/errors'
import { authApi, type TokenPurpose } from '../auth/api'
import { Button } from '../components/ui/Button'
import { Field, TextInput } from '../components/ui/Field'
import { AUTH_CARD, AUTH_LINK, AuthShell } from '../layout/AuthShell'

const MIN_PASSWORD_LENGTH = 8

/** Codes, die einen Link endgueltig entwerten. */
const DEAD_LINK_CODES = ['RESET_TOKEN_INVALID', 'RESET_TOKEN_EXPIRED', 'RESET_TOKEN_USED']

type Status = 'checking' | 'invalid' | 'ready' | 'done'

export function SetPassword() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') ?? ''

  // Fehlt der Token ganz, steht das Ergebnis schon beim ersten Render fest —
  // dafuer braucht es keinen Effekt und keinen Netz-Request.
  const [status, setStatus] = useState<Status>(token ? 'checking' : 'invalid')
  const [purpose, setPurpose] = useState<TokenPurpose>('PASSWORD_RESET')
  const [firstName, setFirstName] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!token) {
      return
    }

    authApi
      .verifyToken(token)
      .then((result) => {
        setPurpose(result.purpose)
        setFirstName(result.firstName)
        setStatus('ready')
      })
      .catch((err: unknown) => {
        // Bewusst fail-open: nur die Token-Codes sperren das Formular. Ein
        // Netz- oder Serverfehler darf einen gueltigen Link nicht entwerten —
        // dann zeigt erst das Absenden den echten Fehler.
        const code = err instanceof ApiError ? err.codes[0] : undefined
        if (code && DEAD_LINK_CODES.includes(code)) {
          setStatus('invalid')
          setError(translateApiError(t, err))
        } else {
          setStatus('ready')
        }
      })
    // `token` ist ein String, `t` pro Sprache stabil — kein Neulauf pro Render.
  }, [token, t])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)

    // minLength am Input greift nur fuer selbst getippte Werte — ein
    // Passwort-Manager-Fill umgeht es, deshalb hier noch einmal.
    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(t('errors.PASSWORD_TOO_SHORT'))
      return
    }
    if (password !== confirm) {
      setError(t('auth.passwordMismatch'))
      return
    }

    setSubmitting(true)
    try {
      await authApi.setPassword(token, password)
      setStatus('done')
    } catch (err) {
      setError(translateApiError(t, err))
    } finally {
      setSubmitting(false)
    }
  }

  if (status === 'checking') {
    return (
      <AuthShell subtitle={t('auth.setPasswordSubtitle')}>
        <div className={AUTH_CARD}>
          <p className="text-sm text-fg-muted">{t('common.loading')}</p>
        </div>
      </AuthShell>
    )
  }

  if (status === 'invalid') {
    return (
      <AuthShell subtitle={t('auth.setPasswordSubtitle')}>
        <div className={AUTH_CARD}>
          <p className="text-base font-semibold text-fg">{t('auth.resetLinkInvalidTitle')}</p>
          <p className="text-sm leading-relaxed text-fg-muted">{error ?? t('errors.RESET_TOKEN_INVALID')}</p>
          <Button fullWidth onClick={() => navigate('/forgot-password')}>
            {t('auth.requestNewLink')}
          </Button>
          <Link to="/login" className={AUTH_LINK}>
            {t('auth.backToLogin')}
          </Link>
        </div>
      </AuthShell>
    )
  }

  if (status === 'done') {
    return (
      <AuthShell subtitle={t('auth.setPasswordSubtitle')}>
        <div className={AUTH_CARD}>
          <p className="text-base font-semibold text-fg">{t('auth.setPasswordDoneTitle')}</p>
          <p className="text-sm leading-relaxed text-fg-muted">{t('auth.setPasswordDone')}</p>
          {/* replace: die Token-URL ist verbraucht, der Zurueck-Knopf darf
              nicht auf einem "Link ungueltig"-Schirm landen. */}
          <Button fullWidth onClick={() => navigate('/login', { replace: true })}>
            {t('auth.toLogin')}
          </Button>
        </div>
      </AuthShell>
    )
  }

  const isInvitation = purpose === 'INVITATION'

  return (
    <AuthShell subtitle={isInvitation ? t('auth.invitationSubtitle', { firstName }) : t('auth.setPasswordSubtitle')}>
      <form onSubmit={handleSubmit} className={AUTH_CARD}>
        <p className="text-sm leading-relaxed text-fg-muted">
          {isInvitation ? t('auth.invitationIntro') : t('auth.setPasswordIntro')}
        </p>

        <Field label={t('auth.newPasswordLabel')} htmlFor="new-password">
          <TextInput
            id="new-password"
            type="password"
            required
            minLength={MIN_PASSWORD_LENGTH}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>

        <Field label={t('auth.confirmPasswordLabel')} htmlFor="confirm-password">
          <TextInput
            id="confirm-password"
            type="password"
            required
            minLength={MIN_PASSWORD_LENGTH}
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
        </Field>

        {error && <p className="text-sm font-medium text-expense">{error}</p>}

        <Button type="submit" fullWidth disabled={submitting}>
          {submitting ? t('auth.setPasswordSubmitting') : t('auth.setPasswordSubmit')}
        </Button>
      </form>
    </AuthShell>
  )
}
