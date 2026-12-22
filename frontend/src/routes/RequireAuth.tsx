import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '@/context/useAuth'

/** Layout route: everything nested inside needs a signed-in user. */
export default function RequireAuth() {
  const { isLoggedIn, user } = useAuth()

  if (!isLoggedIn || !user) return <Navigate to="/login" replace />

  return <Outlet />
}
