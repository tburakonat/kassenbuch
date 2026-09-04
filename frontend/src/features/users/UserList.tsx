import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { Role } from '../../auth/AuthContext'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { SelectInput } from '../../components/ui/Field'
import { formatFullName } from '../../utils/formatName'
import type { ManagedUser } from './types'

const ROLES: Role[] = ['ADMIN', 'EDITOR', 'VIEWER']

interface UserListProps {
  users: ManagedUser[]
  currentUserId: string
  onRoleChange: (id: string, role: Role) => Promise<void>
  onDeactivate: (id: string) => Promise<void>
  onReactivate: (id: string) => Promise<void>
  onResetPassword: (id: string) => Promise<void>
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
  // Die Nutzerin, nicht mehr ein Passwort-String: der Bestaetigungstext
  // nennt ihren Namen.
  const [resetTarget, setResetTarget] = useState<ManagedUser | null>(null)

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
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <Badge tone={u.isActive ? 'income' : 'neutral'}>
                    {u.isActive ? t('users.statusActive') : t('users.statusInactive')}
                  </Badge>
                  {!u.hasPassword && <Badge tone="primary">{t('users.pendingInvite')}</Badge>}
                </div>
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
                <Button variant="secondary" size="sm" onClick={() => setResetTarget(u)}>
                  {u.hasPassword ? t('users.resetPasswordAction') : t('users.resendInviteAction')}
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
          onConfirm={() => void onDeactivate(deactivateTarget.id)}
          onClose={() => setDeactivateTarget(null)}
        />
      )}

      {/* Die Aktion verschickt eine Mail in ein fremdes Postfach und
          entwertet aeltere Links — ohne Bestaetigung waere sie ein Tap ohne
          sichtbare Folge, direkt neben "Deaktivieren". */}
      {resetTarget && (
        <ConfirmDialog
          title={resetTarget.hasPassword ? t('users.resetPasswordConfirmTitle') : t('users.resendInviteConfirmTitle')}
          body={
            resetTarget.hasPassword
              ? t('users.resetPasswordConfirmBody', { name: formatFullName(resetTarget) })
              : t('users.resendInviteConfirmBody', { name: formatFullName(resetTarget) })
          }
          confirmLabel={t('users.resetPasswordConfirmYes')}
          onConfirm={() => void onResetPassword(resetTarget.id)}
          onClose={() => setResetTarget(null)}
        />
      )}
    </>
  )
}
