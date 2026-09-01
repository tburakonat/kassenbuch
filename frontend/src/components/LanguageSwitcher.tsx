import { useTranslation } from 'react-i18next'
import { SUPPORTED_LANGUAGES } from '../i18n'

export function LanguageSwitcher() {
  const { i18n } = useTranslation()

  return (
    <div className="flex rounded-full border border-gray-300 bg-gray-100 p-0.5">
      {SUPPORTED_LANGUAGES.map((lng) => (
        <button
          key={lng}
          type="button"
          onClick={() => i18n.changeLanguage(lng)}
          aria-pressed={i18n.resolvedLanguage === lng}
          className={`rounded-full px-3 py-1 text-xs font-semibold uppercase ${
            i18n.resolvedLanguage === lng ? 'bg-gray-900 text-white' : 'text-gray-600'
          }`}
        >
          {lng}
        </button>
      ))}
    </div>
  )
}
