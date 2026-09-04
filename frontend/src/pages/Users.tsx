import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { translateApiError } from '../api/errors'
import { useAuth, type Role } from '../auth/AuthContext'
import { Card } from '../components/ui/Card'
import { useToast } from '../components/ui/Toast'
import { usersApi } from '../features/users/api'
import { UserForm } from '../features/users/UserForm'
import { UserList } from '../features/users/UserList'
import { useUsers } from '../features/users/useUsers'
import { Fab } from '../layout/Fab'
import { Page } from '../layout/Page'

export function Users() {
  const { user } = useAuth()
  const { t } = useTranslation()
  const { users, refresh } = useUsers()
  const showToast = useToast()
  const [formOpen, setFormOpen] = useState(false)

  const handleRoleChange = async (id: string, role: Role) => {
    try {
      await usersApi.update(id, { role })
      await refresh()
    } catch (err) {
      showToast(translateApiError(t, err))
    }
  }

  const handleDeactivate = async (id: string) => {
    try {
      await usersApi.deactivate(id)
      showToast(t('users.deactivated'))
      await refresh()
    } catch (err) {
      showToast(translateApiError(t, err))
    }
  }

  const handleReactivate = async (id: string) => {
    try {
      await usersApi.update(id, { isActive: true })
      await refresh()
    } catch (err) {
      showToast(translateApiError(t, err))
    }
  }

  const handleResetPassword = async (id: string) => {
    // Bekommt nun ein try/catch wie seine Geschwister — vorher lief ein
    // Fehlschlag als unhandled rejection ins Leere.
    const target = users.find((u) => u.id === id)
    try {
      await usersApi.sendPasswordResetMail(id)
      showToast(target?.hasPassword === false ? t('users.inviteMailSent') : t('users.resetMailSent'))
    } catch (err) {
      showToast(translateApiError(t, err))
    }
    // Kein refresh(): an der Zeile aendert sich nichts.
  }

  const handleCreated = async () => {
    showToast(t('users.invited'))
    await refresh()
  }

  return (
    <>
      <Page title={t('users.pageTitle')}>
        <Card title={t('users.listTitle')} flush>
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
        </Card>
      </Page>

      <Fab label={t('actions.newUser')} onClick={() => setFormOpen(true)} />

      {formOpen && <UserForm onCreated={handleCreated} onClose={() => setFormOpen(false)} />}
    </>
  )
}
