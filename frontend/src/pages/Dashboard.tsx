import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { translateApiError } from '../api/errors'
import { useAuth } from '../auth/AuthContext'
import { IconButton } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { IconDownload } from '../components/ui/icons'
import { useToast } from '../components/ui/Toast'
import { transactionsApi } from '../features/transactions/api'
import { Filters } from '../features/transactions/Filters'
import { SummaryCards } from '../features/transactions/SummaryCards'
import { TransactionForm } from '../features/transactions/TransactionForm'
import { TransactionList } from '../features/transactions/TransactionList'
import { useTransactions } from '../features/transactions/useTransactions'
import { Fab } from '../layout/Fab'
import { Page } from '../layout/Page'

export function Dashboard() {
  const { user } = useAuth()
  const { t, i18n } = useTranslation()
  const { filters, setFilters, transactions, summary, availableMonths, refresh } = useTransactions()
  const showToast = useToast()
  const [formOpen, setFormOpen] = useState(false)
  const canEdit = user?.role !== 'VIEWER'

  const handleDelete = async (id: string) => {
    try {
      await transactionsApi.remove(id)
      showToast(t('toast.deleted'))
      await refresh()
    } catch (err) {
      showToast(translateApiError(t, err))
    }
  }

  const handleCreated = async () => {
    setFormOpen(false)
    showToast(t('toast.created'))
    await refresh()
  }

  const handleExport = async () => {
    try {
      const blob = await transactionsApi.exportCsv(filters, i18n.resolvedLanguage ?? 'de')
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = i18n.resolvedLanguage === 'tr' ? 'islemler.csv' : 'transaktionen.csv'
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
    } catch {
      showToast(t('toast.exportFailed'))
    }
  }

  const filtersActive = Boolean(filters.month || filters.type)

  return (
    <>
      <Page
        title={t('dashboard.title')}
        action={<IconButton label={t('list.export')} icon={<IconDownload />} onClick={handleExport} />}
      >
        <SummaryCards summary={summary} />

        <Filters filters={filters} availableMonths={availableMonths} onChange={setFilters} />

        <Card title={t('list.title')} flush>
          <TransactionList
            transactions={transactions}
            filtersActive={filtersActive}
            onDelete={handleDelete}
            onResetFilters={() => setFilters({})}
            canEdit={canEdit}
          />
        </Card>
      </Page>

      {canEdit && <Fab label={t('actions.newTransaction')} onClick={() => setFormOpen(true)} />}

      {formOpen && <TransactionForm onCreated={handleCreated} onClose={() => setFormOpen(false)} />}
    </>
  )
}
