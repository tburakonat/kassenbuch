import type { ReactNode } from 'react'

type Tone = 'income' | 'expense' | 'neutral' | 'primary'

const TONES: Record<Tone, string> = {
  income: 'bg-tint-income text-income',
  expense: 'bg-tint-expense text-expense',
  neutral: 'bg-tint-neutral text-fg-muted',
  primary: 'bg-tint-primary text-primary',
}

export function Badge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span className={`inline-flex w-fit rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONES[tone]}`}>
      {children}
    </span>
  )
}
