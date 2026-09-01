import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { Role } from '../../auth/AuthContext'
import { formatFullName } from '../../utils/formatName'
import { DeactivateConfirmDialog } from './DeactivateConfirmDialog'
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

export function UserList({ users, currentUserId, onRoleChange, onDeactivate, onReactivate, onResetPassword }: UserListProps) {
  const { t } = useTranslation()
  const [deactivateTarget, setDeactivateTarget] = useState<ManagedUser | null>(null)
  const [resetPassword, setResetPassword] = useState<string | null>(null)

  const handleConfirmDeactivate = async () => {
    if (!deactivateTarget) return
    await onDeactivate(deactivateTarget.id)
    setDeactivateTarget(null)
  }

  const handleResetPassword = async (id: string) => {
    const password = await onResetPassword(id)
    setResetPassword(password)
  }

  return (
    <>
      <div className="hidden md:block">
        <div className="grid grid-cols-[1fr_1fr_140px_100px_220px] gap-2 border-b border-gray-200 pb-2.5 text-xs font-semibold tracking-wide text-gray-500 uppercase">
          <span>{t('users.nameHeader')}</span>
          <span>{t('users.emailHeader')}</span>
          <span>{t('users.roleHeader')}</span>
          <span>{t('users.statusHeader')}</span>
          <span />
        </div>
        {users.map((u) => {
          const isSelf = u.id === currentUserId
          return (
            <div key={u.id} className="grid grid-cols-[1fr_1fr_140px_100px_220px] items-center gap-2 border-b border-gray-100 py-3">
              <span className="truncate text-sm text-gray-900">
                {formatFullName(u)} {isSelf && <span className="text-xs text-gray-400">({t('users.you')})</span>}
              </span>
              <span className="truncate text-sm text-gray-600">{u.email}</span>
              <select
                value={u.role}
                disabled={isSelf}
                onChange={(e) => onRoleChange(u.id, e.target.value as Role)}
                className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm disabled:opacity-50"
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {t(`users.role.${r}`)}
                  </option>
                ))}
              </select>
              <StatusBadge isActive={u.isActive} />
              <div className="flex flex-wrap justify-start gap-1.5">
                <button
                  type="button"
                  onClick={() => handleResetPassword(u.id)}
                  className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-semibold text-gray-700"
                >
                  {t('users.resetPasswordAction')}
                </button>
                {u.isActive ? (
                  <button
                    type="button"
                    disabled={isSelf}
                    onClick={() => setDeactivateTarget(u)}
                    className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-semibold text-gray-700 disabled:opacity-50"
                  >
                    {t('users.deactivateAction')}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onReactivate(u.id)}
                    className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-semibold text-gray-700"
                  >
                    {t('users.reactivateAction')}
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>

      <div className="flex flex-col gap-2.5 md:hidden">
        {users.map((u) => {
          const isSelf = u.id === currentUserId
          return (
            <div key={u.id} className="rounded-lg border border-gray-200 p-3.5">
              <div className="mb-2 flex items-start justify-between gap-2.5">
                <span className="text-base font-semibold text-gray-900">
                  {formatFullName(u)} {isSelf && <span className="text-xs text-gray-400">({t('users.you')})</span>}
                </span>
                <StatusBadge isActive={u.isActive} />
              </div>
              <p className="mb-2 text-sm text-gray-600">{u.email}</p>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={u.role}
                  disabled={isSelf}
                  onChange={(e) => onRoleChange(u.id, e.target.value as Role)}
                  className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm disabled:opacity-50"
                >
                  {ROLES.map((r) => (
                    <option key={r} value={r}>
                      {t(`users.role.${r}`)}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => handleResetPassword(u.id)}
                  className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-semibold text-gray-700"
                >
                  {t('users.resetPasswordAction')}
                </button>
                {u.isActive ? (
                  <button
                    type="button"
                    disabled={isSelf}
                    onClick={() => setDeactivateTarget(u)}
                    className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-semibold text-gray-700 disabled:opacity-50"
                  >
                    {t('users.deactivateAction')}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onReactivate(u.id)}
                    className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-semibold text-gray-700"
                  >
                    {t('users.reactivateAction')}
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {deactivateTarget && (
        <DeactivateConfirmDialog
          target={deactivateTarget}
          onCancel={() => setDeactivateTarget(null)}
          onConfirm={handleConfirmDeactivate}
        />
      )}

      {resetPassword && <ResetPasswordDialog password={resetPassword} onClose={() => setResetPassword(null)} />}
    </>
  )
}

function StatusBadge({ isActive }: { isActive: boolean }) {
  const { t } = useTranslation()
  const classes = isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
  return (
    <span className={`inline-flex w-fit rounded-full px-2.5 py-0.5 text-xs font-semibold ${classes}`}>
      {isActive ? t('users.statusActive') : t('users.statusInactive')}
    </span>
  )
}
