import type { ReactNode } from 'react'

interface CardProps {
  children: ReactNode
  /** Optionale Kartenueberschrift; wird als h2 gerendert. */
  title?: string
  /** Aktion rechts neben der Ueberschrift (z. B. ein Icon-Button). */
  action?: ReactNode
  /** Fuer Listen, die ihre eigenen Innenabstaende und Trennlinien setzen. */
  flush?: boolean
  className?: string
}

export function Card({ children, title, action, flush = false, className = '' }: CardProps) {
  return (
    <section className={`overflow-hidden rounded-2xl border border-line bg-surface ${className}`}>
      {title && (
        <header className={`flex items-center justify-between gap-3 px-4 pt-4 ${flush ? 'border-b border-line pb-3' : ''}`}>
          <h2 className="text-base font-semibold text-fg">{title}</h2>
          {action}
        </header>
      )}
      <div className={flush ? '' : 'p-4'}>{children}</div>
    </section>
  )
}
