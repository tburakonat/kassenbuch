import { api } from '../../api/client'
import type { ChangePasswordInput, CreateUserInput, ManagedUser, UpdateProfileInput, UpdateUserInput } from './types'

export const usersApi = {
  list: () => api.get<ManagedUser[]>('/users'),
  create: (input: CreateUserInput) => api.post<ManagedUser>('/users', input),
  update: (id: string, input: UpdateUserInput) => api.patch<ManagedUser>(`/users/${id}`, input),
  updateMe: (input: UpdateProfileInput) => api.patch<ManagedUser>('/users/me', input),
  deactivate: (id: string) => api.delete<ManagedUser>(`/users/${id}`),
  changeOwnPassword: (input: ChangePasswordInput) => api.patch<{ success: boolean }>('/users/me/password', input),
  resetPassword: (id: string) => api.post<{ password: string }>(`/users/${id}/reset-password`),
}
