import { useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { translateApiError } from '../../api/errors'
import { Button } from '../../components/ui/Button'
import { Field, TextInput } from '../../components/ui/Field'
import { Segmented } from '../../components/ui/Segmented'
import { Sheet, type SheetHandle } from '../../components/ui/Sheet'
import { transactionsApi } from './api'
import { todayIso } from './formatters'
import type { TransactionType } from './types'

const FORM_ID = 'transaction-form'

interface TransactionFormProps {
  onCreated: () => void
  /** Wird gerufen, wenn das Sheet fertig ausgefahren ist — dann darf unmountet werden. */
  onClose: () => void
}

/**
 * Neuer Eintrag als Bottom-Sheet — vom FAB des Dashboards geoeffnet, damit das
 * Formular nicht dauerhaft die halbe Uebersicht belegt.
 */
export function TransactionForm({ onCreated, onClose }: TransactionFormProps) {
  const { t } = useTranslation()
  const sheet = useRef<SheetHandle>(null)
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
      onCreated()
      sheet.current?.close()
    } catch (err) {
      setError(translateApiError(t, err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Sheet
      ref={sheet}
      title={t('form.title')}
      onClose={onClose}
      footer={
        // Liegt ausserhalb des <form> und wird ueber form={FORM_ID}
        // zugeordnet — so bleibt der Knopf beim Scrollen sichtbar.
        <Button type="submit" form={FORM_ID} fullWidth disabled={submitting}>
          {submitting ? t('form.submitting') : t('form.submit')}
        </Button>
      }
    >
      <form id={FORM_ID} onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Field label={t('form.descriptionLabel')} htmlFor="tx-description">
          <TextInput
            id="tx-description"
            type="text"
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t('form.descriptionPlaceholder')}
          />
        </Field>

        <Field label={t('form.amountLabel')} htmlFor="tx-amount">
          <TextInput
            id="tx-amount"
            type="number"
            inputMode="decimal"
            min="0.01"
            step="0.01"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
          />
        </Field>

        <Field label={t('form.typeLabel')}>
          <Segmented<TransactionType>
            label={t('form.typeLabel')}
            value={type}
            onChange={setType}
            options={[
              { value: 'EINNAHME', label: t('form.typeIncome') },
              { value: 'AUSGABE', label: t('form.typeExpense') },
            ]}
          />
        </Field>

        <Field label={t('form.dateLabel')} htmlFor="tx-date">
          <TextInput id="tx-date" type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>

        {error && <p className="text-sm font-medium text-expense">{error}</p>}
      </form>
    </Sheet>
  )
}
