import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { LanguageSwitcher } from '../components/LanguageSwitcher'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { IconLogout } from '../components/ui/icons'
import { useToast } from '../components/ui/Toast'
import { ChangePasswordForm } from '../features/users/ChangePasswordForm'
import { EditProfileForm } from '../features/users/EditProfileForm'
import { Page } from '../layout/Page'
import { formatFullName } from '../utils/formatName'

export function Profile() {
  const { user, logout, refreshUser } = useAuth()
  const navigate = useNavigate()
  const { t } = useTranslation()
  const showToast = useToast()

  if (!user) return null

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  const initials = `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase()

  return (
    <Page title={t('users.profileTitle')}>
      <div className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-4">
        <div
          aria-hidden="true"
          className="flex size-12 shrink-0 items-center justify-center rounded-full bg-tint-primary text-lg font-bold text-primary"
        >
          {initials}
        </div>
        <div className="min-w-0">
          <p className="truncate text-base font-semibold text-fg">{formatFullName(user)}</p>
          <Badge tone="primary">{t(`users.role.${user.role}`)}</Badge>
        </div>
      </div>

      <EditProfileForm
        email={user.email}
        firstName={user.firstName}
        lastName={user.lastName}
        role={user.role}
        onSaved={async () => {
          await refreshUser()
          showToast(t('users.profileSaved'))
        }}
      />

      {/* Ein Passwortwechsel entwertet serverseitig alle bestehenden
          Sessions (passwordChangedAt), also auch die eigene. Ohne das
          Abmelden liefen ab hier alle Requests in 401er. */}
      <ChangePasswordForm onSuccess={() => void logout()} />

      {/* Sprache und Abmelden sassen frueher in jeder Kopfzeile — hier haben
          sie einen festen Platz und der Header bleibt mobil aufgeraeumt. */}
      <Card title={t('settings.title')}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm font-medium text-fg">{t('settings.language')}</span>
          <LanguageSwitcher />
        </div>

        <Button variant="secondary" fullWidth className="mt-4" onClick={handleLogout}>
          <IconLogout className="size-5" />
          {t('settings.logout')}
        </Button>
      </Card>
    </Page>
  )
}
