import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { translateApiError } from '../api/errors'
import { useAuth, type Role } from '../auth/AuthContext'
import { LanguageSwitcher } from '../components/LanguageSwitcher'
import { Toast } from '../components/Toast'
import { usersApi } from '../features/users/api'
import { UserForm } from '../features/users/UserForm'
import { UserList } from '../features/users/UserList'
import { useUsers } from '../features/users/useUsers'
import { formatFullName } from '../utils/formatName'

export function Users() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const { t } = useTranslation()
  const { users, refresh } = useUsers()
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

  const handleRoleChange = async (id: string, role: Role) => {
    try {
      await usersApi.update(id, { role })
      await refresh()
    } catch (err) {
      setToast(translateApiError(t, err))
    }
  }

  const handleDeactivate = async (id: string) => {
    try {
      await usersApi.deactivate(id)
      setToast(t('users.deactivated'))
      await refresh()
    } catch (err) {
      setToast(translateApiError(t, err))
    }
  }

  const handleReactivate = async (id: string) => {
    try {
      await usersApi.update(id, { isActive: true })
      await refresh()
    } catch (err) {
      setToast(translateApiError(t, err))
    }
  }

  const handleResetPassword = async (id: string) => {
    const { password } = await usersApi.resetPassword(id)
    return password
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-gray-200 bg-white px-4 py-3.5 sm:px-10">
        <div className="flex items-center gap-4">
          <span className="truncate text-lg font-bold text-gray-900">{t('users.pageTitle')}</span>
          <button onClick={() => navigate('/dashboard')} className="text-sm font-semibold text-gray-600 hover:text-gray-900">
            {t('users.backToDashboard')}
          </button>
        </div>
        <div className="flex flex-none items-center gap-3.5">
          <LanguageSwitcher />
          <button onClick={() => navigate('/profile')} className="text-sm font-semibold text-gray-600 hover:text-gray-900">
            {t('users.profileLink')}
          </button>
          {user && <span className="hidden text-sm text-gray-600 sm:inline">{t('header.loggedInAs', { name: formatFullName(user) })}</span>}
          <button
            onClick={handleLogout}
            className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-semibold text-gray-600"
          >
            {t('header.logout')}
          </button>
        </div>
      </header>

      <main className="mx-auto flex max-w-4xl flex-col gap-6 px-4 py-6 sm:px-10 sm:py-8">
        <UserForm onCreated={() => { setToast(t('users.created')); refresh() }} />

        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <h2 className="mb-4 text-lg font-semibold text-gray-900">{t('users.listTitle')}</h2>
          {user && (
            <UserList
              users={users}
              currentUserId={user.id}
              onRoleChange={handleRoleChange}
              onDeactivate={handleDeactivate}
              onReactivate={handleReactivate}
              onResetPassword={handleResetPassword}
            />
          )}
        </div>
      </main>

      {toast && <Toast message={toast} />}
    </div>
  )
}
