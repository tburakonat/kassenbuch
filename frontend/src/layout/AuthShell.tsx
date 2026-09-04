import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { LanguageSwitcher } from '../components/LanguageSwitcher'
import { IconLedger } from '../components/ui/icons'

interface AuthShellProps {
  /** Zeile unter dem Markennamen — benennt, was die Seite tut. */
  subtitle: string
  children: ReactNode
}

/**
 * Huelle der oeffentlichen Seiten (Anmelden, Registrieren, Passwort vergessen,
 * Passwort neu setzen).
 *
 * Bewusst ohne ToastProvider und ohne Anmelde-Pruefung: diese Seiten liegen
 * ausserhalb des AppLayout, Rueckmeldungen kommen deshalb als Text im
 * Formular und nicht als Toast.
 */
export function AuthShell({ subtitle, children }: AuthShellProps) {
  const { t } = useTranslation()

  return (
    <div className="flex min-h-dvh flex-col justify-center bg-page px-5 py-10 pt-safe pb-safe">
      <div className="mx-auto w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-primary text-on-primary">
            <IconLedger className="size-7" />
          </div>
          <h1 className="text-2xl font-bold text-fg">{t('app.name')}</h1>
          <p className="mt-1 text-sm text-fg-muted">{subtitle}</p>
        </div>

        {children}

        <div className="mt-8 flex justify-center">
          <LanguageSwitcher />
        </div>
      </div>
    </div>
  )
}

/** Kartenrahmen, den alle oeffentlichen Seiten teilen. */
export const AUTH_CARD = 'flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5'

/** Textlink im Kartenfuss, mit 44px Mindest-Tap-Target. */
export const AUTH_LINK = 'inline-flex min-h-11 items-center justify-center text-sm font-medium text-primary'
