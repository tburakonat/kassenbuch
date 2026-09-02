import type { ButtonHTMLAttributes, ReactNode } from 'react'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'
type Size = 'md' | 'sm'

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-primary text-on-primary hover:bg-primary-hover',
  secondary: 'border border-line bg-surface text-fg hover:border-secondary',
  ghost: 'text-fg-muted hover:text-fg',
  danger: 'bg-expense text-on-expense hover:opacity-90',
}

const SIZES: Record<Size, string> = {
  md: 'min-h-11 px-5 text-base',
  sm: 'min-h-9 px-3.5 text-sm',
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  fullWidth?: boolean
}

export function Button({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className = '',
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-colors disabled:opacity-50 ${VARIANTS[variant]} ${SIZES[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...props}
    />
  )
}

interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  /** Wird zu aria-label und title — Icon-Buttons haben nie sichtbaren Text. */
  label: string
  icon: ReactNode
  tone?: 'default' | 'danger'
}

/** Quadratischer 44px-Button — die kleinste Flaeche, die auf dem Handy noch zuverlaessig treffbar ist. */
export function IconButton({ label, icon, tone = 'default', className = '', ...props }: IconButtonProps) {
  const toneClass = tone === 'danger' ? 'text-fg-muted hover:text-expense' : 'text-fg-muted hover:text-fg'
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`inline-flex size-11 shrink-0 items-center justify-center rounded-full transition-colors ${toneClass} ${className}`}
      {...props}
    >
      {icon}
    </button>
  )
}
