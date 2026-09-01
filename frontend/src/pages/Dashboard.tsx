import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'

export function Dashboard() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="mx-auto max-w-2xl rounded-lg bg-white p-8 shadow">
        <h1 className="mb-4 text-2xl font-semibold text-gray-900">Eingeloggt als {user?.name}</h1>
        <p className="mb-6 text-gray-600">{user?.email}</p>
        <button
          onClick={handleLogout}
          className="rounded bg-gray-800 px-4 py-2 font-medium text-white hover:bg-gray-900"
        >
          Abmelden
        </button>
      </div>
    </div>
  )
}
