import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { translateApiError } from '../../api/errors'
import type { Role } from '../../auth/AuthContext'
import { usersApi } from './api'

interface EditProfileFormProps {
  email: string
  firstName: string
  lastName: string
  role: Role
  onSaved: () => void
}

export function EditProfileForm({ email, firstName: initialFirstName, lastName: initialLastName, role, onSaved }: EditProfileFormProps) {
  const { t } = useTranslation()
  const [firstName, setFirstName] = useState(initialFirstName)
  const [lastName, setLastName] = useState(initialLastName)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await usersApi.updateMe({ firstName, lastName })
      onSaved()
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
      <h2 className="mb-4 text-lg font-semibold text-gray-900">{t('users.profileSectionTitle')}</h2>

      <div className="flex flex-col gap-4 sm:max-w-sm">
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold text-gray-600">{t('users.emailReadonlyLabel')}</label>
          <p className="rounded-lg bg-gray-50 px-3 py-2.5 text-base text-gray-600">{email}</p>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold text-gray-600">{t('users.roleHeader')}</label>
          <p className="rounded-lg bg-gray-50 px-3 py-2.5 text-base text-gray-600">{t(`users.role.${role}`)}</p>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold text-gray-600" htmlFor="profile-first-name">
            {t('users.firstNameLabel')}
          </label>
          <input
            id="profile-first-name"
            type="text"
            required
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            className={inputClass}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold text-gray-600" htmlFor="profile-last-name">
            {t('users.lastNameLabel')}
          </label>
          <input
            id="profile-last-name"
            type="text"
            required
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            className={inputClass}
          />
        </div>

        {error && <p className="text-sm font-medium text-red-700">{error}</p>}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-bold text-gray-900 hover:bg-amber-400 disabled:opacity-50 sm:w-auto"
        >
          {submitting ? t('users.submitting') : t('users.saveProfile')}
        </button>
      </div>
    </form>
  )
}
