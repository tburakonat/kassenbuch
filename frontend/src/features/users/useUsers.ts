import { useCallback, useEffect, useState } from 'react'
import { usersApi } from './api'
import type { ManagedUser } from './types'

export function useUsers() {
  const [users, setUsers] = useState<ManagedUser[]>([])
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      setUsers(await usersApi.list())
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  return { users, loading, refresh }
}
