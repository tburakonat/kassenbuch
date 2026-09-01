import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { translateApiError } from '../../api/errors'
import { transactionsApi } from './api'
import { todayIso } from './formatters'
import type { TransactionType } from './types'

export function TransactionForm({ onCreated }: { onCreated: () => void }) {
  const { t } = useTranslation()
  const [date, setDate] = useState(todayIso())
  const [description, setDescription] = useState('')
  const [type, setType] = useState<TransactionType>('EINNAHME')
  const [amount, setAmount] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await transactionsApi.create({ date, description, type, amount: Number(amount.replace(',', '.')) })
      setDescription('')
      setAmount('')
      onCreated()
    } catch (err) {
      setError(translateApiError(t, err))
    } finally {
      setSubmitting(false)
    }
  }

  const inputClass =
    'box-border w-full rounded-lg border border-gray-300 px-3 py-2.5 text-base focus:border-gray-900 focus:outline-none'

  return (
    <form onSubmit={handleSubmit} className="rounded-xl border border-gray-200 bg-white p-5">
      <h2 className="mb-4 text-lg font-semibold text-gray-900">{t('form.title')}</h2>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:flex-wrap">
        <div className="flex flex-col gap-1.5 sm:w-40">
          <label className="text-xs font-semibold text-gray-600" htmlFor="tx-date">
            {t('form.dateLabel')}
          </label>
          <input
            id="tx-date"
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className={inputClass}
          />
        </div>

        <div className="flex flex-1 flex-col gap-1.5">
          <label className="text-xs font-semibold text-gray-600" htmlFor="tx-description">
            {t('form.descriptionLabel')}
          </label>
          <input
            id="tx-description"
            type="text"
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t('form.descriptionPlaceholder')}
            className={inputClass}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold text-gray-600">{t('form.typeLabel')}</label>
          <div className="flex overflow-hidden rounded-lg border border-gray-300">
            <button
              type="button"
              onClick={() => setType('EINNAHME')}
              className={`flex-1 px-4 py-2.5 text-sm font-semibold sm:flex-none ${
                type === 'EINNAHME' ? 'bg-green-700 text-white' : 'bg-white text-gray-600'
              }`}
            >
              {t('form.typeIncome')}
            </button>
            <button
              type="button"
              onClick={() => setType('AUSGABE')}
              className={`flex-1 px-4 py-2.5 text-sm font-semibold sm:flex-none ${
                type === 'AUSGABE' ? 'bg-red-700 text-white' : 'bg-white text-gray-600'
              }`}
            >
              {t('form.typeExpense')}
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-1.5 sm:w-36">
          <label className="text-xs font-semibold text-gray-600" htmlFor="tx-amount">
            {t('form.amountLabel')}
          </label>
          <input
            id="tx-amount"
            type="number"
            min="0.01"
            step="0.01"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
            className={inputClass}
          />
        </div>

        {error && <p className="w-full text-sm font-medium text-red-700">{error}</p>}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-bold text-gray-900 hover:bg-amber-400 disabled:opacity-50 sm:w-auto"
        >
          {submitting ? t('form.submitting') : t('form.submit')}
        </button>
      </div>
    </form>
  )
}
