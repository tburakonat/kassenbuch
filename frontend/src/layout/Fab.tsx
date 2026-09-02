import { IconPlus } from '../components/ui/icons'

/**
 * Schwebender Aktionsknopf ueber der Tab-Leiste. Sitzt in einem zentrierten
 * Container, damit er am Desktop an der Inhaltsspalte klebt statt am
 * Fensterrand.
 */
export function Fab({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(var(--spacing-nav)+1rem+env(safe-area-inset-bottom))] z-20 mx-auto flex max-w-xl justify-end px-4">
      <button
        type="button"
        aria-label={label}
        title={label}
        onClick={onClick}
        className="pointer-events-auto inline-flex size-14 items-center justify-center rounded-full bg-primary text-on-primary shadow-lg transition-colors hover:bg-primary-hover"
      >
        <IconPlus className="size-7" />
      </button>
    </div>
  )
}
