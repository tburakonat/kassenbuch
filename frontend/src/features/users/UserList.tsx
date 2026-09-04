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
  onApprove: (id: string) => Promise<void>
}

export function UserList({
  users,
  currentUserId,
  onRoleChange,
  onDeactivate,
  onReactivate,
  onApprove,
}: UserListProps) {
  const { t } = useTranslation()
  const [deactivateTarget, setDeactivateTarget] = useState<ManagedUser | null>(null)
  const [rejectTarget, setRejectTarget] = useState<ManagedUser | null>(null)

  return (
    <>
      <ul className="divide-y divide-line">
        {users.map((u) => {
          const isSelf = u.id === currentUserId
          const isPending = u.isActive && u.approvedAt === null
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
                {/* Ein Badge statt mehrerer: die drei Zustaende schliessen
                    sich aus, und die Spalte ist shrink-0 — ein zweites Badge
                    wuerde auf 375px die Namensspalte auffressen. */}
                <div className="flex shrink-0 flex-col items-end gap-1">
                  {!u.isActive ? (
                    <Badge tone="neutral">{t('users.statusInactive')}</Badge>
                  ) : u.approvedAt === null ? (
                    <Badge tone="primary">{t('users.statusPending')}</Badge>
                  ) : (
                    <Badge tone="income">{t('users.statusActive')}</Badge>
                  )}
                </div>
              </div>

              {/* Wartende bekommen kein Rollen-Select: erst freischalten, dann
                  Rolle. Ein graues disabled-Select ohne Erklaerung sieht wie
                  ein Fehler aus, deshalb ganz weglassen. */}
              {isPending ? null : (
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
              )}

              <div className="flex flex-wrap gap-2">
                {isPending ? (
                  <>
                    <Button size="sm" onClick={() => void onApprove(u.id)}>
                      {t('users.approveAction')}
                    </Button>
                    <Button variant="secondary" size="sm" onClick={() => setRejectTarget(u)}>
                      {t('users.rejectAction')}
                    </Button>
                  </>
                ) : (
                  <>
                    {u.isActive ? (
                      <Button variant="secondary" size="sm" disabled={isSelf} onClick={() => setDeactivateTarget(u)}>
                        {t('users.deactivateAction')}
                      </Button>
                    ) : (
                      <Button variant="secondary" size="sm" onClick={() => onReactivate(u.id)}>
                        {t('users.reactivateAction')}
                      </Button>
                    )}
                  </>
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

      {/* "Ablehnen" ist ein Deaktivieren: das Konto bleibt bestehen, faellt
          aber aus der Wartegruppe und kann spaeter noch freigeschaltet
          werden. Deshalb derselbe Endpunkt, nur andere Worte. */}
      {rejectTarget && (
        <ConfirmDialog
          title={t('users.rejectConfirmTitle')}
          body={t('users.rejectConfirmBody', { name: formatFullName(rejectTarget) })}
          confirmLabel={t('users.rejectConfirmYes')}
          onConfirm={() => void onDeactivate(rejectTarget.id)}
          onClose={() => setRejectTarget(null)}
        />
      )}

    </>
  )
}
