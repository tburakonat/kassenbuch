import { useTranslation } from 'react-i18next'
import { Button } from '../../components/ui/Button'
import { Sheet } from '../../components/ui/Sheet'

interface ResetPasswordDialogProps {
  password: string
  onClose: () => void
}

export function ResetPasswordDialog({ password, onClose }: ResetPasswordDialogProps) {
  const { t } = useTranslation()

  return (
    <Sheet
      title={t('users.resetPasswordDialogTitle')}
      onClose={onClose}
      footer={
        <Button fullWidth onClick={onClose}>
          {t('common.close')}
        </Button>
      }
    >
      <p className="mb-4 text-sm leading-relaxed text-fg-muted">{t('users.resetPasswordDialogBody')}</p>
      <p className="rounded-xl border border-line bg-page px-3.5 py-3 text-center font-mono text-base font-semibold text-fg select-all">
        {password}
      </p>
    </Sheet>
  )
}
