import { Navigate, Outlet } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth, type Role } from '../auth/AuthContext'
import { ToastProvider } from '../components/ui/Toast'
import { BottomNav } from './BottomNav'

/**
 * Gemeinsame App-Huelle aller geschuetzten Seiten: pruefte Anmeldung, haelt
 * die Tab-Leiste ueber allen Routen stabil (kein Neuaufbau beim Wechsel) und
 * begrenzt den Inhalt auf eine zentrierte Spalte, damit die App auch am
 * Desktop wie eine Handy-App wirkt.
 */
export function AppLayout() {
  const { user, loading } = useAuth()
  const { t } = useTranslation()

  if (loading) {
    return <div className="flex min-h-dvh items-center justify-center text-fg-muted">{t('common.loading')}</div>
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  return (
    <ToastProvider>
      <div className="min-h-dvh bg-page">
        <Outlet />
        <BottomNav role={user.role} />
      </div>
    </ToastProvider>
  )
}

/** Rollenschranke fuer einzelne Routen innerhalb des Layouts. */
export function RequireRole({ roles, children }: { roles: Role[]; children: React.ReactNode }) {
  const { user } = useAuth()

  if (!user || !roles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />
  }

  return <>{children}</>
}
