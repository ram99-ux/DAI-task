import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import PageLoader from '../components/PageLoader'

export default function RoleRoute({ allow }) {
  const { isLoading, isAuthenticated, user } = useAuth()

  if (isLoading) {
    return <PageLoader label="Checking your session..." />
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  if (!allow.includes(user.role)) {
    return <Navigate to="/forbidden" replace />
  }

  return <Outlet />
}
