import { api } from '../../api/client'
import type { CreateTransactionInput, Summary, Transaction, TransactionFilters } from './types'

function buildQuery(filters: TransactionFilters, extra?: Record<string, string>): string {
  const params = new URLSearchParams()
  if (filters.month) params.set('month', filters.month)
  if (filters.type) params.set('type', filters.type)
  if (extra) {
    for (const [key, value] of Object.entries(extra)) params.set(key, value)
  }
  const qs = params.toString()
  return qs ? `?${qs}` : ''
}

export const transactionsApi = {
  list: (filters: TransactionFilters) => api.get<Transaction[]>(`/transactions${buildQuery(filters)}`),
  summary: (filters: TransactionFilters) => api.get<Summary>(`/transactions/summary${buildQuery(filters)}`),
  create: (input: CreateTransactionInput) => api.post<Transaction>('/transactions', input),
  remove: (id: string) => api.delete<Transaction>(`/transactions/${id}`),
  exportCsv: (filters: TransactionFilters, lang: string) =>
    api.getBlob(`/transactions/export${buildQuery(filters, { lang })}`),
}
