import { useCallback, useEffect, useState } from 'react'
import { transactionsApi } from './api'
import { currentMonthKey } from './formatters'
import type { Summary, Transaction, TransactionFilters } from './types'

const EMPTY_SUMMARY: Summary = { income: 0, expense: 0, balance: 0 }

function extractMonths(transactions: Transaction[]): string[] {
  const months = new Set(transactions.map((tx) => tx.date.slice(0, 7)))
  months.add(currentMonthKey())
  return [...months].sort().reverse()
}

export function useTransactions() {
  const [filters, setFilters] = useState<TransactionFilters>({})
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [summary, setSummary] = useState<Summary>(EMPTY_SUMMARY)
  const [availableMonths, setAvailableMonths] = useState<string[]>([])
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      const [list, sum, allForMonths] = await Promise.all([
        transactionsApi.list(filters),
        transactionsApi.summary(filters),
        transactionsApi.list({}),
      ])
      setTransactions(list)
      setSummary(sum)
      setAvailableMonths(extractMonths(allForMonths))
    } finally {
      setLoading(false)
    }
  }, [filters])

  useEffect(() => {
    refresh()
  }, [refresh])

  return { filters, setFilters, transactions, summary, availableMonths, loading, refresh }
}
