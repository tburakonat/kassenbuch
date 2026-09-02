import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react'

/**
 * Gemeinsame Optik aller Eingabefelder. text-base entspricht 16px — darunter
 * zoomt iOS beim Fokussieren automatisch in die Seite hinein.
 */
const CONTROL =
  'box-border min-h-11 w-full rounded-xl border border-line bg-page px-3.5 py-2.5 text-base text-fg placeholder:text-fg-muted focus:border-primary focus:outline-none disabled:opacity-50'

interface FieldProps {
  label: string
  htmlFor?: string
  children: ReactNode
}

export function Field({ label, htmlFor, children }: FieldProps) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label className="text-xs font-semibold tracking-wide text-fg-muted uppercase" htmlFor={htmlFor}>
        {label}
      </label>
      {children}
    </div>
  )
}

export function TextInput({ className = '', ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`${CONTROL} ${className}`} {...props} />
}

export function SelectInput({ className = '', ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={`${CONTROL} ${className}`} {...props} />
}

/** Nicht editierbarer Wert in Feld-Optik (z. B. E-Mail und Rolle im Profil). */
export function ReadonlyValue({ children }: { children: ReactNode }) {
  return <p className="min-h-11 rounded-xl bg-page px-3.5 py-2.5 text-base text-fg-muted">{children}</p>
}
