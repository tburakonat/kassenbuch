import type { ReactNode } from 'react'

interface PageProps {
  title: string
  /** Genau eine kontextuelle Aktion rechts im Kopf — mehr wird mobil zu eng. */
  action?: ReactNode
  children: ReactNode
}

export function Page({ title, action, children }: PageProps) {
  return (
    <>
      {/* Balken ueber die volle Breite, Inhalt darin auf dieselbe Spalte
          begrenzt wie main — sonst schwebt der Kopf am Desktop als Streifen. */}
      <header className="sticky top-0 z-20 border-b border-line bg-surface pt-safe">
        <div className="mx-auto flex min-h-14 max-w-xl items-center justify-between gap-2 px-4">
          <h1 className="truncate text-lg font-bold text-fg">{title}</h1>
          {action}
        </div>
      </header>

      {/* Unterer Abstand haelt den letzten Inhalt frei von Tab-Leiste und Home-Indicator. */}
      <main className="mx-auto flex max-w-xl flex-col gap-4 px-4 py-4 pb-[calc(var(--spacing-nav)+1.5rem+env(safe-area-inset-bottom))]">
        {children}
      </main>
    </>
  )
}
