import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import PageLoader from '../components/PageLoader'

export default function GuestRoute() {
  const { isLoading, isAuthenticated } = useAuth()

  if (isLoading) {
    return <PageLoader label="Checking your session..." />
  }

  if (isAuthenticated) {
    return <Navigate to="/" replace />
  }

  return <Outlet />
}
