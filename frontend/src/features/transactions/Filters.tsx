import { useTranslation } from 'react-i18next'
import { monthLabel } from './formatters'
import type { TransactionFilters, TransactionType } from './types'

interface FiltersProps {
  filters: TransactionFilters
  availableMonths: string[]
  onChange: (filters: TransactionFilters) => void
}

export function Filters({ filters, availableMonths, onChange }: FiltersProps) {
  const { t, i18n } = useTranslation()
  const lang = i18n.resolvedLanguage ?? 'de'
  const selectClass =
    'box-border w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-base focus:border-gray-900 focus:outline-none'

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
      <div className="flex flex-col gap-1.5 sm:w-56">
        <label className="text-xs font-semibold text-gray-600" htmlFor="filter-month">
          {t('filters.monthLabel')}
        </label>
        <select
          id="filter-month"
          value={filters.month ?? 'all'}
          onChange={(e) => onChange({ ...filters, month: e.target.value === 'all' ? undefined : e.target.value })}
          className={selectClass}
        >
          <option value="all">{t('filters.allMonths')}</option>
          {availableMonths.map((month) => (
            <option key={month} value={month}>
              {monthLabel(month, lang)}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-1.5 sm:w-56">
        <label className="text-xs font-semibold text-gray-600" htmlFor="filter-type">
          {t('filters.typeLabel')}
        </label>
        <select
          id="filter-type"
          value={filters.type ?? 'all'}
          onChange={(e) =>
            onChange({ ...filters, type: e.target.value === 'all' ? undefined : (e.target.value as TransactionType) })
          }
          className={selectClass}
        >
          <option value="all">{t('filters.allTypes')}</option>
          <option value="EINNAHME">{t('form.typeIncome')}</option>
          <option value="AUSGABE">{t('form.typeExpense')}</option>
        </select>
      </div>

      <button
        type="button"
        onClick={() => onChange({})}
        className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-600 sm:w-auto"
      >
        {t('filters.reset')}
      </button>
    </div>
  )
}
