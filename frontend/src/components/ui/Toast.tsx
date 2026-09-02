import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'

interface ToastState {
  text: string
  /** Steigt bei jeder Meldung, damit auch zweimal dieselbe Nachricht neu einblendet. */
  id: number
}

const ToastContext = createContext<((message: string) => void) | null>(null)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastState | null>(null)
  const nextId = useRef(0)

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 2500)
    return () => clearTimeout(timer)
  }, [toast])

  const showToast = useCallback((text: string) => {
    nextId.current += 1
    setToast({ text, id: nextId.current })
  }, [])

  return (
    <ToastContext.Provider value={showToast}>
      {children}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          /* Ueber dem FAB, damit laengere Meldungen nicht darunter verschwinden. */
          className="pointer-events-none fixed inset-x-0 bottom-[calc(var(--spacing-nav)+5.5rem+env(safe-area-inset-bottom))] z-50 flex justify-center px-4"
        >
          <span className="rounded-full bg-primary px-5 py-3 text-center text-sm font-medium text-on-primary shadow-lg">
            {toast.text}
          </span>
        </div>
      )}
    </ToastContext.Provider>
  )
}

export function useToast() {
  const showToast = useContext(ToastContext)
  if (!showToast) {
    throw new Error('useToast must be used within a ToastProvider')
  }
  return showToast
}
