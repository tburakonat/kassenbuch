interface SegmentedOption<T extends string> {
  value: T
  label: string
}

interface SegmentedProps<T extends string> {
  /** Wird als aria-label der Gruppe verwendet. */
  label: string
  options: SegmentedOption<T>[]
  value: T
  onChange: (value: T) => void
  /** Kompakt = inhaltsbreite Pillen statt gleich breiter Segmente. */
  compact?: boolean
}

/**
 * Segmentierte Auswahl — auf dem Handy deutlich schneller zu bedienen als ein
 * Select mit zwei bis drei Optionen. Wird fuer Einnahme/Ausgabe, den
 * Art-Filter und die Sprachwahl verwendet.
 */
export function Segmented<T extends string>({ label, options, value, onChange, compact = false }: SegmentedProps<T>) {
  return (
    <div role="group" aria-label={label} className="flex rounded-xl border border-line bg-page p-1">
      {options.map((option) => {
        const isActive = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={isActive}
            onClick={() => onChange(option.value)}
            className={`min-h-9 rounded-lg px-3 text-sm font-semibold transition-colors ${
              compact ? '' : 'flex-1'
            } ${isActive ? 'bg-primary text-on-primary' : 'text-fg-muted'}`}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
