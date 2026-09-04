import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { translateApiError } from '../api/errors'
import { authApi } from '../auth/api'
import { Button } from '../components/ui/Button'
import { Field, TextInput } from '../components/ui/Field'
import { AUTH_CARD, AUTH_LINK, AuthShell } from '../layout/AuthShell'

const MIN_PASSWORD_LENGTH = 8

export function Register() {
  const { t } = useTranslation()
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [sent, setSent] = useState(false)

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
      await authApi.register({ firstName, lastName, email, password })
      setSent(true)
    } catch (err) {
      setError(translateApiError(t, err))
    } finally {
      setSubmitting(false)
    }
  }

  if (sent) {
    return (
      <AuthShell subtitle={t('auth.registerSubtitle')}>
        <div className={AUTH_CARD}>
          <p className="text-base font-semibold text-fg">{t('auth.registerSentTitle')}</p>
          <p className="text-sm leading-relaxed text-fg-muted">{t('auth.registerSentBody', { email })}</p>
          <Link to="/login" className={AUTH_LINK}>
            {t('auth.backToLogin')}
          </Link>
        </div>
      </AuthShell>
    )
  }

  return (
    <AuthShell subtitle={t('auth.registerSubtitle')}>
      <form onSubmit={handleSubmit} className={AUTH_CARD}>
        <p className="text-sm leading-relaxed text-fg-muted">{t('auth.registerIntro')}</p>

        <Field label={t('users.firstNameLabel')} htmlFor="register-first-name">
          <TextInput
            id="register-first-name"
            type="text"
            required
            autoComplete="given-name"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
          />
        </Field>

        <Field label={t('users.lastNameLabel')} htmlFor="register-last-name">
          <TextInput
            id="register-last-name"
            type="text"
            required
            autoComplete="family-name"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
          />
        </Field>

        <Field label={t('auth.emailLabel')} htmlFor="register-email">
          <TextInput
            id="register-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Field>

        <Field label={t('auth.passwordLabel')} htmlFor="register-password">
          <TextInput
            id="register-password"
            type="password"
            required
            minLength={MIN_PASSWORD_LENGTH}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>

        <Field label={t('auth.confirmPasswordLabel')} htmlFor="register-confirm">
          <TextInput
            id="register-confirm"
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
          {submitting ? t('auth.registerSubmitting') : t('auth.registerSubmit')}
        </Button>

        <Link to="/login" className={AUTH_LINK}>
          {t('auth.backToLogin')}
        </Link>
      </form>
    </AuthShell>
  )
}
