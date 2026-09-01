// Normally empty: dev uses the Vite proxy, production the nginx proxy
// (both same-origin, see vite.config.ts / nginx.conf). Only set
// VITE_API_URL for a split deployment where the backend has its own origin.
const API_URL = `${import.meta.env.VITE_API_URL ?? ''}/api`

export class ApiError extends Error {
  status: number
  codes: string[]

  constructor(status: number, message: string, codes: string[] = []) {
    super(message)
    this.status = status
    this.codes = codes
  }
}

async function parseErrorBody(res: Response): Promise<{ message?: string; codes?: string[] }> {
  return res.json().catch(() => ({}))
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  })

  if (!res.ok) {
    const body = await parseErrorBody(res)
    throw new ApiError(res.status, body.message ?? res.statusText, body.codes ?? [])
  }

  if (res.status === 204) {
    return undefined as T
  }

  return res.json() as Promise<T>
}

async function requestBlob(path: string): Promise<Blob> {
  const res = await fetch(`${API_URL}${path}`, { credentials: 'include' })

  if (!res.ok) {
    const body = await parseErrorBody(res)
    throw new ApiError(res.status, body.message ?? res.statusText, body.codes ?? [])
  }

  return res.blob()
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'POST', body: body ? JSON.stringify(body) : undefined }),
  patch: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'PATCH', body: body ? JSON.stringify(body) : undefined }),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
  getBlob: (path: string) => requestBlob(path),
}
