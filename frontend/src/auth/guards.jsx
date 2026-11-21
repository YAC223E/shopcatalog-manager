import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from './useAuth'
import { FullPageLoader } from '../components/ui/Spinner'
import { strings } from '../lib/strings'

export function ProtectedRoute() {
  const { isAuthenticated, bootstrapping } = useAuth()
  const location = useLocation()

  if (bootstrapping) return <FullPageLoader />
  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }
  return <Outlet />
}

export function PublicOnlyRoute({ children }) {
  const { isAuthenticated, bootstrapping } = useAuth()

  if (bootstrapping) return <FullPageLoader label={strings.ui.preparing} />
  if (isAuthenticated) return <Navigate to="/" replace />
  return children
}
