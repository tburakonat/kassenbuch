import { useTranslation } from 'react-i18next'
import { formatCurrency } from './formatters'
import type { Summary } from './types'

export function SummaryCards({ summary }: { summary: Summary }) {
  const { t, i18n } = useTranslation()
  const lang = i18n.resolvedLanguage ?? 'de'

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <div className="rounded-xl border border-gray-200 bg-white p-5">
        <div className="mb-2 text-xs font-semibold tracking-wide text-gray-500 uppercase">{t('summary.income')}</div>
        <div className="text-2xl font-bold text-green-700">+{formatCurrency(summary.income, lang)}</div>
      </div>
      <div className="rounded-xl border border-gray-200 bg-white p-5">
        <div className="mb-2 text-xs font-semibold tracking-wide text-gray-500 uppercase">{t('summary.expense')}</div>
        <div className="text-2xl font-bold text-red-700">-{formatCurrency(summary.expense, lang)}</div>
      </div>
      <div className="rounded-xl border border-gray-900 bg-gray-900 p-5">
        <div className="mb-2 text-xs font-semibold tracking-wide text-gray-300 uppercase">{t('summary.balance')}</div>
        <div className="text-2xl font-bold text-white">{formatCurrency(summary.balance, lang)}</div>
      </div>
    </div>
  )
}
