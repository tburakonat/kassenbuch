import { Navigate, Route, BrowserRouter as Router, Routes } from 'react-router-dom'
import { AuthProvider } from './auth/AuthContext'
import { AppLayout, RequireRole } from './layout/AppLayout'
import { Dashboard } from './pages/Dashboard'
import { ForgotPassword } from './pages/ForgotPassword'
import { Login } from './pages/Login'
import { Profile } from './pages/Profile'
import { Register } from './pages/Register'
import { SetPassword } from './pages/SetPassword'
import { Users } from './pages/Users'

function App() {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          {/* Oeffentlich und bewusst ohne Umleitung fuer Eingeloggte: ein
              Reset-Link muss auch funktionieren, wenn noch eine alte
              Session im Browser liegt. */}
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/set-password" element={<SetPassword />} />

          {/* Layout-Route: Anmelde-Pruefung und Tab-Leiste einmal fuer alle
              geschuetzten Seiten, statt pro Seite eine eigene Kopfzeile. */}
          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route
              path="/users"
              element={
                <RequireRole roles={['ADMIN']}>
                  <Users />
                </RequireRole>
              }
            />
            <Route path="/profile" element={<Profile />} />
          </Route>

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AuthProvider>
    </Router>
  )
}

export default App
