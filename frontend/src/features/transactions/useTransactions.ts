import { useCallback, useEffect, useState } from 'react'
import { transactionsApi } from './api'
import type { Summary, Transaction, TransactionFilters } from './types'

const EMPTY_SUMMARY: Summary = { income: 0, expense: 0, balance: 0 }

export function useTransactions() {
  const [filters, setFilters] = useState<TransactionFilters>({})
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [summary, setSummary] = useState<Summary>(EMPTY_SUMMARY)
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      const [list, sum] = await Promise.all([transactionsApi.list(filters), transactionsApi.summary(filters)])
      setTransactions(list)
      setSummary(sum)
    } finally {
      setLoading(false)
    }
  }, [filters])

  useEffect(() => {
    refresh()
  }, [refresh])

  return { filters, setFilters, transactions, summary, loading, refresh }
}
