import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { DeleteConfirmDialog } from './DeleteConfirmDialog'
import { formatCurrency, formatDate } from './formatters'
import type { Transaction } from './types'

interface TransactionListProps {
  transactions: Transaction[]
  filtersActive: boolean
  onDelete: (id: string) => Promise<void>
  onResetFilters: () => void
  canEdit?: boolean
}

export function TransactionList({ transactions, filtersActive, onDelete, onResetFilters, canEdit = true }: TransactionListProps) {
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
      <div className="flex flex-col items-center gap-3 px-5 py-12 text-center">
        <p className="text-base font-semibold text-gray-900">
          {filtersActive ? t('list.emptyTitleFiltered') : t('list.emptyTitleNoData')}
        </p>
        <p className="max-w-sm text-sm leading-relaxed text-gray-600">
          {filtersActive ? t('list.emptyBodyFiltered') : t('list.emptyBodyNoData')}
        </p>
        {filtersActive && (
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-1 rounded-lg border border-gray-300 bg-gray-50 px-4 py-2 text-sm font-semibold text-gray-900"
          >
            {t('filters.reset')}
          </button>
        )}
      </div>
    )
  }

  return (
    <>
      {/* Desktop table */}
      <div className="hidden md:block">
        <div className="grid grid-cols-[110px_1fr_110px_130px_40px] gap-2 border-b border-gray-200 pb-2.5 text-xs font-semibold tracking-wide text-gray-500 uppercase">
          <span>{t('list.dateHeader')}</span>
          <span>{t('list.descriptionHeader')}</span>
          <span>{t('list.typeHeader')}</span>
          <span className="text-right">{t('list.amountHeader')}</span>
          <span />
        </div>
        {transactions.map((tx) => (
          <div
            key={tx.id}
            className="grid grid-cols-[110px_1fr_110px_130px_40px] items-center gap-2 border-b border-gray-100 py-3"
          >
            <span className="text-sm text-gray-500">{formatDate(tx.date, lang)}</span>
            <span className="truncate text-sm text-gray-900">{tx.description}</span>
            <span>
              <TypeBadge type={tx.type} label={tx.type === 'EINNAHME' ? t('form.typeIncome') : t('form.typeExpense')} />
            </span>
            <span
              className={`text-right text-sm font-semibold ${tx.type === 'EINNAHME' ? 'text-green-700' : 'text-red-700'}`}
            >
              {tx.type === 'EINNAHME' ? '+' : '-'}
              {formatCurrency(Number(tx.amount), lang)}
            </span>
            {canEdit && (
              <button
                type="button"
                onClick={() => setDeleteTarget(tx)}
                title={t('list.deleteAction')}
                className="justify-self-end p-1 text-gray-400 hover:text-red-700"
              >
                ✕
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Mobile cards */}
      <div className="flex flex-col gap-2.5 md:hidden">
        {transactions.map((tx) => (
          <div key={tx.id} className="rounded-lg border border-gray-200 p-3.5">
            <div className="mb-2 flex items-start justify-between gap-2.5">
              <span className="text-base font-semibold text-gray-900">{tx.description}</span>
              {canEdit && (
                <button
                  type="button"
                  onClick={() => setDeleteTarget(tx)}
                  title={t('list.deleteAction')}
                  className="p-1 text-lg text-gray-400"
                >
                  ✕
                </button>
              )}
            </div>
            <div className="flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-500">{formatDate(tx.date, lang)}</span>
                <TypeBadge type={tx.type} label={tx.type === 'EINNAHME' ? t('form.typeIncome') : t('form.typeExpense')} />
              </div>
              <span
                className={`text-base font-bold ${tx.type === 'EINNAHME' ? 'text-green-700' : 'text-red-700'}`}
              >
                {tx.type === 'EINNAHME' ? '+' : '-'}
                {formatCurrency(Number(tx.amount), lang)}
              </span>
            </div>
          </div>
        ))}
      </div>

      {deleteTarget && (
        <DeleteConfirmDialog target={deleteTarget} onCancel={() => setDeleteTarget(null)} onConfirm={handleConfirmDelete} />
      )}
    </>
  )
}

function TypeBadge({ type, label }: { type: Transaction['type']; label: string }) {
  const classes =
    type === 'EINNAHME' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${classes}`}>{label}</span>
}
