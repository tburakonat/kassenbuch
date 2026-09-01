import { useTranslation } from 'react-i18next'
import { formatFullName } from '../../utils/formatName'
import type { ManagedUser } from './types'

interface DeactivateConfirmDialogProps {
  target: ManagedUser
  onCancel: () => void
  onConfirm: () => void
}

export function DeactivateConfirmDialog({ target, onCancel, onConfirm }: DeactivateConfirmDialogProps) {
  const { t } = useTranslation()

  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/50 p-5">
      <div className="w-full max-w-sm rounded-xl bg-white p-6">
        <h3 className="mb-2.5 text-lg font-semibold text-gray-900">{t('users.deactivateConfirmTitle')}</h3>
        <p className="mb-5 text-sm leading-relaxed text-gray-600">
          {t('users.deactivateConfirmBody', { name: formatFullName(target) })}
        </p>
        <div className="flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-900"
          >
            {t('users.deactivateConfirmCancel')}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-lg bg-red-700 px-4 py-2.5 text-sm font-bold text-white"
          >
            {t('users.deactivateConfirmYes')}
          </button>
        </div>
      </div>
    </div>
  )
}
