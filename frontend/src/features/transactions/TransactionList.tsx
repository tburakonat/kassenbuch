import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Badge } from '../../components/ui/Badge'
import { Button, IconButton } from '../../components/ui/Button'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { IconTrash } from '../../components/ui/icons'
import { formatCurrency, formatDate } from './formatters'
import type { Transaction } from './types'

interface TransactionListProps {
  transactions: Transaction[]
  filtersActive: boolean
  onDelete: (id: string) => Promise<void>
  onResetFilters: () => void
  canEdit?: boolean
}

export function TransactionList({
  transactions,
  filtersActive,
  onDelete,
  onResetFilters,
  canEdit = true,
}: TransactionListProps) {
  const { t, i18n } = useTranslation()
  const lang = i18n.resolvedLanguage ?? 'de'
  const [deleteTarget, setDeleteTarget] = useState<Transaction | null>(null)

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    await onDelete(deleteTarget.id)
    setDeleteTarget(null)
  }

  if (transactions.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 px-5 py-10 text-center">
        <p className="text-base font-semibold text-fg">
          {filtersActive ? t('list.emptyTitleFiltered') : t('list.emptyTitleNoData')}
        </p>
        <p className="max-w-sm text-sm leading-relaxed text-fg-muted">
          {filtersActive ? t('list.emptyBodyFiltered') : t('list.emptyBodyNoData')}
        </p>
        {filtersActive && (
          <Button variant="secondary" size="sm" onClick={onResetFilters}>
            {t('filters.reset')}
          </Button>
        )}
      </div>
    )
  }

  return (
    <>
      {/* Eine Zeilenliste fuer alle Breiten — die frueher zusaetzliche
          Desktop-Tabelle war doppelte Pflege ohne Mehrwert. */}
      <ul className="divide-y divide-line">
        {transactions.map((tx) => {
          const isIncome = tx.type === 'EINNAHME'
          return (
            <li key={tx.id} className="flex items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-base font-medium text-fg">{tx.description}</p>
                <div className="mt-1 flex items-center gap-2">
                  <span className="text-xs text-fg-muted">{formatDate(tx.date, lang)}</span>
                  <Badge tone={isIncome ? 'income' : 'expense'}>
                    {isIncome ? t('form.typeIncome') : t('form.typeExpense')}
                  </Badge>
                </div>
              </div>

              <span className={`shrink-0 text-base font-bold ${isIncome ? 'text-income' : 'text-expense'}`}>
                {isIncome ? '+' : '-'}
                {formatCurrency(Number(tx.amount), lang)}
              </span>

              {canEdit && (
                <IconButton
                  label={t('list.deleteAction')}
                  tone="danger"
                  icon={<IconTrash className="size-5" />}
                  onClick={() => setDeleteTarget(tx)}
                />
              )}
            </li>
          )
        })}
      </ul>

      {deleteTarget && (
        <ConfirmDialog
          title={t('list.deleteConfirmTitle')}
          body={t('list.deleteConfirmBody', { description: deleteTarget.description })}
          confirmLabel={t('list.deleteConfirmYes')}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={handleConfirmDelete}
        />
      )}
    </>
  )
}
