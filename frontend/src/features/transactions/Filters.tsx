import { useTranslation } from 'react-i18next'
import { Button } from '../../components/ui/Button'
import { SelectInput } from '../../components/ui/Field'
import { Segmented } from '../../components/ui/Segmented'
import { monthLabel } from './formatters'
import type { TransactionFilters, TransactionType } from './types'

interface FiltersProps {
  filters: TransactionFilters
  availableMonths: string[]
  onChange: (filters: TransactionFilters) => void
}

type TypeOption = TransactionType | 'all'

export function Filters({ filters, availableMonths, onChange }: FiltersProps) {
  const { t, i18n } = useTranslation()
  const lang = i18n.resolvedLanguage ?? 'de'
  const filtersActive = Boolean(filters.month || filters.type)

  return (
    <div className="flex flex-col gap-3">
      <SelectInput
        aria-label={t('filters.monthLabel')}
        value={filters.month ?? 'all'}
        onChange={(e) => onChange({ ...filters, month: e.target.value === 'all' ? undefined : e.target.value })}
      >
        <option value="all">{t('filters.allMonths')}</option>
        {availableMonths.map((month) => (
          <option key={month} value={month}>
            {monthLabel(month, lang)}
          </option>
        ))}
      </SelectInput>

      <Segmented<TypeOption>
        label={t('filters.typeLabel')}
        value={filters.type ?? 'all'}
        onChange={(type) => onChange({ ...filters, type: type === 'all' ? undefined : type })}
        options={[
          { value: 'all', label: t('filters.allTypes') },
          { value: 'EINNAHME', label: t('form.typeIncome') },
          { value: 'AUSGABE', label: t('form.typeExpense') },
        ]}
      />

      {filtersActive && (
        <Button variant="secondary" size="sm" className="self-start" onClick={() => onChange({})}>
          {t('filters.reset')}
        </Button>
      )}
    </div>
  )
}
