import { api } from '../api/client'
import i18n, { SUPPORTED_LANGUAGES, type SupportedLanguage } from '../i18n'

/** Muss zu PASSWORD_RESET_TOKEN_TTL_HOURS im Backend passen. */
export const RESET_LINK_TTL_HOURS = 2

/**
 * Aktuelle Sprache in der Form, die das Backend-DTO akzeptiert.
 *
 * Bewusst `resolvedLanguage` und nicht `language`: mit dem Browser-Detector
 * kann `language` "de-DE"/"tr-TR" sein, was `@IsIn(['de','tr'])` mit 400
 * ablehnt. `resolvedLanguage` ist auf supportedLngs eingeschraenkt.
 */
export function currentLocale(): SupportedLanguage {
  const resolved = i18n.resolvedLanguage
  return SUPPORTED_LANGUAGES.includes(resolved as SupportedLanguage) ? (resolved as SupportedLanguage) : 'de'
}

export interface RegisterInput {
  email: string
  firstName: string
  lastName: string
  password: string
}

export const authApi = {
  /**
   * Legt ein Konto an, das sich noch nicht anmelden kann — ein Admin muss es
   * erst freischalten. Die Rolle vergibt der Server (VIEWER).
   */
  register: (input: RegisterInput) =>
    api.post<{ success: boolean }>('/auth/register', { ...input, locale: currentLocale() }),

  /** Antwortet immer mit Erfolg — auch fuer unbekannte Adressen. */
  forgotPassword: (email: string) =>
    api.post<{ success: boolean }>('/auth/forgot-password', { email, locale: currentLocale() }),

  /** Prueft einen Link, ohne ihn zu verbrauchen. */
  verifyToken: (token: string) => api.post<{ firstName: string }>('/auth/verify-token', { token }),

  /** Setzt das Passwort. Legt bewusst KEINE Session an. */
  setPassword: (token: string, password: string) =>
    api.post<{ success: boolean }>('/auth/set-password', { token, password }),
}
