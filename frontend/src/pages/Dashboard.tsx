import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { translateApiError } from '../api/errors'
import { LanguageSwitcher } from '../components/LanguageSwitcher'
import { Toast } from '../components/Toast'
import { useAuth } from '../auth/AuthContext'
import { ChangePasswordForm } from '../features/users/ChangePasswordForm'
import { transactionsApi } from '../features/transactions/api'
import { Filters } from '../features/transactions/Filters'
import { SummaryCards } from '../features/transactions/SummaryCards'
import { TransactionForm } from '../features/transactions/TransactionForm'
import { TransactionList } from '../features/transactions/TransactionList'
import { useTransactions } from '../features/transactions/useTransactions'

export function Dashboard() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const { t, i18n } = useTranslation()
  const { filters, setFilters, transactions, summary, availableMonths, refresh } = useTransactions()
  const [toast, setToast] = useState<string | null>(null)
  const [showChangePassword, setShowChangePassword] = useState(false)
  const canEdit = user?.role !== 'VIEWER'

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 2500)
    return () => clearTimeout(timer)
  }, [toast])

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  const handleDelete = async (id: string) => {
    try {
      await transactionsApi.remove(id)
      setToast(t('toast.deleted'))
      await refresh()
    } catch (err) {
      setToast(translateApiError(t, err))
    }
  }

  const handleExport = async () => {
    try {
      const blob = await transactionsApi.exportCsv(filters, i18n.resolvedLanguage ?? 'de')
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = i18n.resolvedLanguage === 'tr' ? 'islemler.csv' : 'transaktionen.csv'
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
    } catch {
      setToast(t('toast.exportFailed'))
    }
  }

  const filtersActive = Boolean(filters.month || filters.type)

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-gray-200 bg-white px-4 py-3.5 sm:px-10">
        <div className="flex items-center gap-4">
          <span className="truncate text-lg font-bold text-gray-900">{t('dashboard.title')}</span>
          {user?.role === 'ADMIN' && (
            <button onClick={() => navigate('/users')} className="text-sm font-semibold text-gray-600 hover:text-gray-900">
              {t('users.navLink')}
            </button>
          )}
        </div>
        <div className="flex flex-none items-center gap-3.5">
          <LanguageSwitcher />
          <span className="hidden text-sm text-gray-600 sm:inline">{t('header.loggedInAs', { name: user?.name })}</span>
          <button onClick={() => setShowChangePassword(true)} className="text-sm font-semibold text-gray-600 hover:text-gray-900">
            {t('users.changePasswordLink')}
          </button>
          <button
            onClick={handleLogout}
            className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-semibold text-gray-600"
          >
            {t('header.logout')}
          </button>
        </div>
      </header>

      <main className="mx-auto flex max-w-4xl flex-col gap-6 px-4 py-6 sm:px-10 sm:py-8">
        <SummaryCards summary={summary} />

        {canEdit && <TransactionForm onCreated={() => refresh()} />}

        <Filters filters={filters} availableMonths={availableMonths} onChange={setFilters} />

        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-gray-900">{t('list.title')}</h2>
            <button
              type="button"
              onClick={handleExport}
              className="rounded-lg border border-amber-500 px-3.5 py-2 text-sm font-bold text-amber-700"
            >
              {t('list.export')}
            </button>
          </div>

          <TransactionList
            transactions={transactions}
            filtersActive={filtersActive}
            onDelete={handleDelete}
            onResetFilters={() => setFilters({})}
            canEdit={canEdit}
          />
        </div>
      </main>

      {showChangePassword && (
        <ChangePasswordForm
          onClose={() => setShowChangePassword(false)}
          onSuccess={() => {
            setShowChangePassword(false)
            setToast(t('users.passwordChanged'))
          }}
        />
      )}

      {toast && <Toast message={toast} />}
    </div>
  )
}
