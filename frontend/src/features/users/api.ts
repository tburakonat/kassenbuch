import { api } from '../../api/client'
import type { ChangePasswordInput, ManagedUser, UpdateProfileInput, UpdateUserInput } from './types'

export const usersApi = {
  list: () => api.get<ManagedUser[]>('/users'),
  update: (id: string, input: UpdateUserInput) => api.patch<ManagedUser>(`/users/${id}`, input),
  /** Schaltet ein registriertes Konto frei und schickt der Person eine Mail. */
  approve: (id: string) => api.post<ManagedUser>(`/users/${id}/approve`),
  updateMe: (input: UpdateProfileInput) => api.patch<ManagedUser>('/users/me', input),
  deactivate: (id: string) => api.delete<ManagedUser>(`/users/${id}`),
  changeOwnPassword: (input: ChangePasswordInput) => api.patch<{ success: boolean }>('/users/me/password', input),
}
