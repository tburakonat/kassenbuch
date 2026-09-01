import { useTranslation } from 'react-i18next'

interface ResetPasswordDialogProps {
  password: string
  onClose: () => void
}

export function ResetPasswordDialog({ password, onClose }: ResetPasswordDialogProps) {
  const { t } = useTranslation()

  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/50 p-5">
      <div className="w-full max-w-sm rounded-xl bg-white p-6">
        <h3 className="mb-2.5 text-lg font-semibold text-gray-900">{t('users.resetPasswordDialogTitle')}</h3>
        <p className="mb-4 text-sm leading-relaxed text-gray-600">{t('users.resetPasswordDialogBody')}</p>
        <p className="mb-5 select-all rounded-lg border border-gray-300 bg-gray-50 px-3 py-2.5 text-center font-mono text-base font-semibold text-gray-900">
          {password}
        </p>
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-bold text-gray-900"
          >
            {t('users.resetPasswordDialogClose')}
          </button>
        </div>
      </div>
    </div>
  )
}
