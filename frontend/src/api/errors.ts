import type { TFunction } from 'i18next'
import { ApiError } from './client'

export function translateApiError(t: TFunction, error: unknown): string {
  const fallback = t('errors.GENERIC')
  if (error instanceof ApiError && error.codes.length > 0) {
    return t(`errors.${error.codes[0]}`, { defaultValue: fallback })
  }
  return fallback
}
