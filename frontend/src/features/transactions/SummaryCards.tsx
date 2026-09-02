import { useTranslation } from 'react-i18next'
import { formatCurrency } from './formatters'
import type { Summary } from './types'

export function SummaryCards({ summary }: { summary: Summary }) {
  const { t, i18n } = useTranslation()
  const lang = i18n.resolvedLanguage ?? 'de'

  return (
    <div className="flex flex-col gap-3">
      {/* Saldo als "Hero": eigene dunkle Flaeche, damit die Goldzahl in beiden
          Farbschemata genug Kontrast hat. */}
      <div className="rounded-2xl bg-hero px-5 py-6">
        <div className="text-xs font-semibold tracking-wide text-hero-fg/70 uppercase">{t('summary.balance')}</div>
        <div className="mt-1 text-3xl font-bold text-hero-accent">{formatCurrency(summary.balance, lang)}</div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-line bg-surface p-4">
          <div className="text-xs font-semibold tracking-wide text-fg-muted uppercase">{t('summary.income')}</div>
          <div className="mt-1 text-lg font-bold text-income">+{formatCurrency(summary.income, lang)}</div>
        </div>
        <div className="rounded-2xl border border-line bg-surface p-4">
          <div className="text-xs font-semibold tracking-wide text-fg-muted uppercase">{t('summary.expense')}</div>
          <div className="mt-1 text-lg font-bold text-expense">-{formatCurrency(summary.expense, lang)}</div>
        </div>
      </div>
    </div>
  )
}
