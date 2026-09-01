import { useTranslation } from 'react-i18next'
import type { Transaction } from './types'

interface DeleteConfirmDialogProps {
  target: Transaction
  onCancel: () => void
  onConfirm: () => void
}

export function DeleteConfirmDialog({ target, onCancel, onConfirm }: DeleteConfirmDialogProps) {
  const { t } = useTranslation()

  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/50 p-5">
      <div className="w-full max-w-sm rounded-xl bg-white p-6">
        <h3 className="mb-2.5 text-lg font-semibold text-gray-900">{t('list.deleteConfirmTitle')}</h3>
        <p className="mb-5 text-sm leading-relaxed text-gray-600">
          {t('list.deleteConfirmBody', { description: target.description })}
        </p>
        <div className="flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-900"
          >
            {t('list.deleteConfirmCancel')}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-lg bg-red-700 px-4 py-2.5 text-sm font-bold text-white"
          >
            {t('list.deleteConfirmYes')}
          </button>
        </div>
      </div>
    </div>
  )
}
