import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import { translateApiError } from '../api/errors'
import { useAuth } from '../auth/AuthContext'
import { Button } from '../components/ui/Button'
import { Field, TextInput } from '../components/ui/Field'
import { AUTH_CARD, AUTH_LINK, AuthShell } from '../layout/AuthShell'

export function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const { t } = useTranslation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await login(email, password)
      navigate('/dashboard')
    } catch (err) {
      setError(translateApiError(t, err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthShell subtitle={t('auth.subtitle')}>
      <form onSubmit={handleSubmit} className={AUTH_CARD}>
        <Field label={t('auth.emailLabel')} htmlFor="email">
          <TextInput
            id="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Field>

        <Field label={t('auth.passwordLabel')} htmlFor="password">
          <TextInput
            id="password"
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>

        {error && <p className="text-sm font-medium text-expense">{error}</p>}

        <Button type="submit" fullWidth disabled={submitting}>
          {submitting ? t('auth.submitting') : t('auth.submit')}
        </Button>

        {/* Ein Link, kein Button: es ist Navigation, kein Formular-Vorgang. */}
        <Link to="/forgot-password" className={AUTH_LINK}>
          {t('auth.forgotLink')}
        </Link>

        <Link to="/register" className={AUTH_LINK}>
          {t('auth.registerLink')}
        </Link>
      </form>
    </AuthShell>
  )
}
