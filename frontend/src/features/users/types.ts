import type { Role } from '../../auth/AuthContext'

export interface ManagedUser {
  id: string
  email: string
  firstName: string
  lastName: string
  role: Role
  isActive: boolean
  createdAt: string
  /**
   * `null` = wartet noch auf die Freischaltung durch einen Admin und kann
   * sich nicht anmelden. Auswertung immer in dieser Reihenfolge:
   * `!isActive` -> inaktiv, sonst `approvedAt === null` -> wartet, sonst aktiv.
   */
  approvedAt: string | null
}

export interface UpdateUserInput {
  firstName?: string
  lastName?: string
  role?: Role
  isActive?: boolean
}

export interface UpdateProfileInput {
  firstName: string
  lastName: string
}

export interface ChangePasswordInput {
  currentPassword: string
  newPassword: string
}
