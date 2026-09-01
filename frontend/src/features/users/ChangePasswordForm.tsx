import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { translateApiError } from '../../api/errors'
import { usersApi } from './api'

export function ChangePasswordForm({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const { t } = useTranslation()
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await usersApi.changeOwnPassword({ currentPassword, newPassword })
      onSuccess()
    } catch (err) {
      setError(translateApiError(t, err))
    } finally {
      setSubmitting(false)
    }
  }

  const inputClass =
    'box-border w-full rounded-lg border border-gray-300 px-3 py-2.5 text-base focus:border-gray-900 focus:outline-none'

  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/50 p-5">
      <form onSubmit={handleSubmit} className="w-full max-w-sm rounded-xl bg-white p-6">
        <h3 className="mb-4 text-lg font-semibold text-gray-900">{t('users.changePasswordTitle')}</h3>

        <label className="mb-1 block text-xs font-semibold text-gray-600" htmlFor="current-password">
          {t('users.currentPasswordLabel')}
        </label>
        <input
          id="current-password"
          type="password"
          required
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          className={`${inputClass} mb-4`}
        />

        <label className="mb-1 block text-xs font-semibold text-gray-600" htmlFor="new-password">
          {t('users.newPasswordLabel')}
        </label>
        <input
          id="new-password"
          type="password"
          required
          minLength={8}
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          className={`${inputClass} mb-4`}
        />

        {error && <p className="mb-4 text-sm font-medium text-red-700">{error}</p>}

        <div className="flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-900"
          >
            {t('users.deactivateConfirmCancel')}
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-bold text-gray-900 disabled:opacity-50"
          >
            {submitting ? t('users.submitting') : t('users.changePasswordSubmit')}
          </button>
        </div>
      </form>
    </div>
  )
}
