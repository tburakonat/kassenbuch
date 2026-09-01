import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { translateApiError } from '../../api/errors'
import type { Role } from '../../auth/AuthContext'
import { usersApi } from './api'

const ROLES: Role[] = ['ADMIN', 'EDITOR', 'VIEWER']

export function UserForm({ onCreated }: { onCreated: () => void }) {
  const { t } = useTranslation()
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<Role>('VIEWER')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await usersApi.create({ email, name, password, role })
      setEmail('')
      setName('')
      setPassword('')
      setRole('VIEWER')
      onCreated()
    } catch (err) {
      setError(translateApiError(t, err))
    } finally {
      setSubmitting(false)
    }
  }

  const inputClass =
    'box-border w-full rounded-lg border border-gray-300 px-3 py-2.5 text-base focus:border-gray-900 focus:outline-none'

  return (
    <form onSubmit={handleSubmit} className="rounded-xl border border-gray-200 bg-white p-5">
      <h2 className="mb-4 text-lg font-semibold text-gray-900">{t('users.formTitle')}</h2>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:flex-wrap">
        <div className="flex flex-1 flex-col gap-1.5 sm:min-w-40">
          <label className="text-xs font-semibold text-gray-600" htmlFor="user-name">
            {t('users.nameLabel')}
          </label>
          <input
            id="user-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={inputClass}
          />
        </div>

        <div className="flex flex-1 flex-col gap-1.5 sm:min-w-48">
          <label className="text-xs font-semibold text-gray-600" htmlFor="user-email">
            {t('users.emailLabel')}
          </label>
          <input
            id="user-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputClass}
          />
        </div>

        <div className="flex flex-col gap-1.5 sm:w-44">
          <label className="text-xs font-semibold text-gray-600" htmlFor="user-password">
            {t('users.passwordLabel')}
          </label>
          <input
            id="user-password"
            type="text"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
          />
        </div>

        <div className="flex flex-col gap-1.5 sm:w-36">
          <label className="text-xs font-semibold text-gray-600" htmlFor="user-role">
            {t('users.roleLabel')}
          </label>
          <select id="user-role" value={role} onChange={(e) => setRole(e.target.value as Role)} className={inputClass}>
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {t(`users.role.${r}`)}
              </option>
            ))}
          </select>
        </div>

        {error && <p className="w-full text-sm font-medium text-red-700">{error}</p>}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-bold text-gray-900 hover:bg-amber-400 disabled:opacity-50 sm:w-auto"
        >
          {submitting ? t('users.submitting') : t('users.submit')}
        </button>
      </div>
    </form>
  )
}
