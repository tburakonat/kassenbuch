import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { LanguageSwitcher } from '../components/LanguageSwitcher'
import { Toast } from '../components/Toast'
import { ChangePasswordForm } from '../features/users/ChangePasswordForm'
import { EditProfileForm } from '../features/users/EditProfileForm'

export function Profile() {
  const { user, logout, refreshUser } = useAuth()
  const navigate = useNavigate()
  const { t } = useTranslation()
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 2500)
    return () => clearTimeout(timer)
  }, [toast])

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  if (!user) return null

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-gray-200 bg-white px-4 py-3.5 sm:px-10">
        <div className="flex items-center gap-4">
          <span className="truncate text-lg font-bold text-gray-900">{t('users.profileTitle')}</span>
          <button onClick={() => navigate('/dashboard')} className="text-sm font-semibold text-gray-600 hover:text-gray-900">
            {t('users.backToDashboard')}
          </button>
        </div>
        <div className="flex flex-none items-center gap-3.5">
          <LanguageSwitcher />
          <button
            onClick={handleLogout}
            className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-semibold text-gray-600"
          >
            {t('header.logout')}
          </button>
        </div>
      </header>

      <main className="mx-auto flex max-w-lg flex-col gap-6 px-4 py-6 sm:px-10 sm:py-8">
        <EditProfileForm
          email={user.email}
          firstName={user.firstName}
          lastName={user.lastName}
          role={user.role}
          onSaved={async () => {
            await refreshUser()
            setToast(t('users.profileSaved'))
          }}
        />

        <ChangePasswordForm onSuccess={() => setToast(t('users.passwordChanged'))} />
      </main>

      {toast && <Toast message={toast} />}
    </div>
  )
}
