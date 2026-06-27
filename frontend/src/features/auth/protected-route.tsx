import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/features/auth/use-auth'
import { getDefaultRouteForRole, getPostAuthRoute, hasCompletedBodyProfile } from '@/features/auth/route-utils'

export function ProtectedRoute() {
  const { isAuthenticated, isBootstrapping, user } = useAuth()
  const location = useLocation()

  if (isBootstrapping) {
    return <RouteLoader label="Đang kiểm tra phiên đăng nhập" />
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  if (user?.role === 'user') {
    const isBodyOnboardingRoute = location.pathname === '/onboarding/body'

    if (!hasCompletedBodyProfile(user) && !isBodyOnboardingRoute) {
      return <Navigate to="/onboarding/body" replace />
    }

    if (hasCompletedBodyProfile(user) && isBodyOnboardingRoute) {
      return <Navigate to="/dashboard" replace />
    }
  }

  return <Outlet />
}

export function PublicOnlyRoute() {
  const { isAuthenticated, isBootstrapping, user } = useAuth()

  if (isBootstrapping) {
    return <RouteLoader label="Đang chuẩn bị ứng dụng" />
  }

  if (isAuthenticated) {
    return <Navigate to={getPostAuthRoute(user)} replace />
  }

  return <Outlet />
}

export function RoleRoute({ role }: { role: 'pt' | 'user' }) {
  const { isAuthenticated, isBootstrapping, user } = useAuth()

  if (isBootstrapping) {
    return <RouteLoader label="Đang tải quyền truy cập" />
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  if (user?.role !== role) {
    return <Navigate to={getPostAuthRoute(user) ?? getDefaultRouteForRole(user?.role)} replace />
  }

  return <Outlet />
}

function RouteLoader({ label }: { label: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center px-6 text-center text-sm text-[var(--text-secondary)]">
      <div className="glass-card rounded-[28px] px-8 py-6">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[var(--accent-cyan)]">Formos</p>
        <p className="mt-4">{label}</p>
      </div>
    </div>
  )
}
