import type { Role } from '../../auth/AuthContext'

export interface ManagedUser {
  id: string
  email: string
  firstName: string
  lastName: string
  role: Role
  isActive: boolean
  createdAt: string
  /** false = eingeladen, hat aber noch kein Passwort gesetzt. */
  hasPassword: boolean
}

export interface CreateUserInput {
  email: string
  firstName: string
  lastName: string
  role: Role
}

export interface UpdateUserInput {
  email?: string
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
