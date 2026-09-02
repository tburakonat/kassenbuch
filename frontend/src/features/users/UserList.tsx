import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { Role } from '../../auth/AuthContext'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { SelectInput } from '../../components/ui/Field'
import { formatFullName } from '../../utils/formatName'
import { ResetPasswordDialog } from './ResetPasswordDialog'
import type { ManagedUser } from './types'

const ROLES: Role[] = ['ADMIN', 'EDITOR', 'VIEWER']

interface UserListProps {
  users: ManagedUser[]
  currentUserId: string
  onRoleChange: (id: string, role: Role) => Promise<void>
  onDeactivate: (id: string) => Promise<void>
  onReactivate: (id: string) => Promise<void>
  onResetPassword: (id: string) => Promise<string>
}

export function UserList({
  users,
  currentUserId,
  onRoleChange,
  onDeactivate,
  onReactivate,
  onResetPassword,
}: UserListProps) {
  const { t } = useTranslation()
  const [deactivateTarget, setDeactivateTarget] = useState<ManagedUser | null>(null)
  const [resetPassword, setResetPassword] = useState<string | null>(null)

  const handleConfirmDeactivate = async () => {
    if (!deactivateTarget) return
    await onDeactivate(deactivateTarget.id)
    setDeactivateTarget(null)
  }

  const handleResetPassword = async (id: string) => {
    setResetPassword(await onResetPassword(id))
  }

  return (
    <>
      <ul className="divide-y divide-line">
        {users.map((u) => {
          const isSelf = u.id === currentUserId
          return (
            <li key={u.id} className="flex flex-col gap-3 px-4 py-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-base font-medium text-fg">
                    {formatFullName(u)}
                    {isSelf && <span className="ml-1 text-xs text-fg-muted">({t('users.you')})</span>}
                  </p>
                  <p className="truncate text-sm text-fg-muted">{u.email}</p>
                </div>
                <Badge tone={u.isActive ? 'income' : 'neutral'}>
                  {u.isActive ? t('users.statusActive') : t('users.statusInactive')}
                </Badge>
              </div>

              <SelectInput
                aria-label={t('users.roleLabel')}
                value={u.role}
                disabled={isSelf}
                onChange={(e) => onRoleChange(u.id, e.target.value as Role)}
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {t(`users.role.${r}`)}
                  </option>
                ))}
              </SelectInput>

              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" size="sm" onClick={() => handleResetPassword(u.id)}>
                  {t('users.resetPasswordAction')}
                </Button>
                {u.isActive ? (
                  <Button variant="secondary" size="sm" disabled={isSelf} onClick={() => setDeactivateTarget(u)}>
                    {t('users.deactivateAction')}
                  </Button>
                ) : (
                  <Button variant="secondary" size="sm" onClick={() => onReactivate(u.id)}>
                    {t('users.reactivateAction')}
                  </Button>
                )}
              </div>
            </li>
          )
        })}
      </ul>

      {deactivateTarget && (
        <ConfirmDialog
          title={t('users.deactivateConfirmTitle')}
          body={t('users.deactivateConfirmBody', { name: formatFullName(deactivateTarget) })}
          confirmLabel={t('users.deactivateConfirmYes')}
          onCancel={() => setDeactivateTarget(null)}
          onConfirm={handleConfirmDeactivate}
        />
      )}

      {resetPassword && <ResetPasswordDialog password={resetPassword} onClose={() => setResetPassword(null)} />}
    </>
  )
}
