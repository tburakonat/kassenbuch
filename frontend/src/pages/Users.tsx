import { useTranslation } from 'react-i18next'
import { translateApiError } from '../api/errors'
import { useAuth, type Role } from '../auth/AuthContext'
import { Card } from '../components/ui/Card'
import { useToast } from '../components/ui/Toast'
import { usersApi } from '../features/users/api'
import { UserList } from '../features/users/UserList'
import { useUsers } from '../features/users/useUsers'
import { Page } from '../layout/Page'

export function Users() {
  const { user } = useAuth()
  const { t } = useTranslation()
  const { users, refresh } = useUsers()
  const showToast = useToast()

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

  const handleApprove = async (id: string) => {
    try {
      await usersApi.approve(id)
      showToast(t('users.approved'))
      await refresh()
    } catch (err) {
      showToast(translateApiError(t, err))
    }
  }

  return (
    <Page title={t('users.pageTitle')}>
      <Card title={t('users.listTitle')} flush>
        {user && (
          <UserList
            users={users}
            currentUserId={user.id}
            onRoleChange={handleRoleChange}
            onDeactivate={handleDeactivate}
            onReactivate={handleReactivate}
            onApprove={handleApprove}
          />
        )}
      </Card>
    </Page>
  )
}
