const LOCALE_MAP: Record<string, string> = { de: 'de-DE', tr: 'tr-TR' }

function localeFor(lang: string): string {
  return LOCALE_MAP[lang] ?? 'de-DE'
}

export function formatCurrency(amount: number, lang: string): string {
  return new Intl.NumberFormat(localeFor(lang), { style: 'currency', currency: 'EUR' }).format(amount)
}

export function formatDate(isoDate: string, lang: string): string {
  return new Intl.DateTimeFormat(localeFor(lang), { timeZone: 'UTC' }).format(new Date(isoDate))
}

export function currentMonthKey(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

export function todayIso(): string {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

export function monthLabel(monthKey: string, lang: string): string {
  const [year, month] = monthKey.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, 1))
  return new Intl.DateTimeFormat(localeFor(lang), { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(date)
}
