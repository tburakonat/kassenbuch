export type TransactionType = 'EINNAHME' | 'AUSGABE'

export interface Transaction {
  id: string
  date: string
  description: string
  type: TransactionType
  amount: string
  createdById: string
  createdAt: string
  updatedAt: string
  deletedAt: string | null
}

export interface Summary {
  income: number
  expense: number
  balance: number
}

export interface TransactionFilters {
  month?: string
  type?: TransactionType
}

export interface CreateTransactionInput {
  date: string
  description: string
  type: TransactionType
  amount: number
}
