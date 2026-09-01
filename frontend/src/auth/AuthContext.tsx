import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { api } from '../api/client'

export type Role = 'ADMIN' | 'EDITOR' | 'VIEWER'

interface User {
  id: string
  email: string
  firstName: string
  lastName: string
  role: Role
}

interface AuthContextValue {
  user: User | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api
      .get<User>('/auth/me')
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setLoading(false))
  }, [])

  const login = async (email: string, password: string) => {
    const { user: loggedInUser } = await api.post<{ user: User }>('/auth/login', { email, password })
    setUser(loggedInUser)
  }

  const logout = async () => {
    await api.post('/auth/logout')
    setUser(null)
  }

  const refreshUser = async () => {
    const freshUser = await api.get<User>('/auth/me')
    setUser(freshUser)
  }

  return <AuthContext.Provider value={{ user, loading, login, logout, refreshUser }}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return ctx
}
