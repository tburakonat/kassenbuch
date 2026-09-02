import { useTranslation } from 'react-i18next'
import { SUPPORTED_LANGUAGES } from '../i18n'
import { Segmented } from './ui/Segmented'

export function LanguageSwitcher() {
  const { t, i18n } = useTranslation()
  const current = (i18n.resolvedLanguage ?? 'de') as (typeof SUPPORTED_LANGUAGES)[number]

  return (
    <Segmented
      compact
      label={t('settings.language')}
      value={current}
      onChange={(lng) => void i18n.changeLanguage(lng)}
      options={SUPPORTED_LANGUAGES.map((lng) => ({ value: lng, label: t(`settings.languageName.${lng}`) }))}
    />
  )
}
