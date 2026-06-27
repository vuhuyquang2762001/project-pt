import type { SessionUser } from '@/lib/auth-storage'

export function getDefaultRouteForRole(role?: 'user' | 'pt') {
  return role === 'pt' ? '/clients' : '/dashboard'
}

export function hasCompletedBodyProfile(user?: SessionUser | null) {
  if (!user || user.role !== 'user') {
    return true
  }

  return Boolean(user.biologicalSex) && Boolean(user.goal) && user.height != null && user.weight != null && user.age != null
}

export function getPostAuthRoute(user?: SessionUser | null) {
  if (user?.role === 'pt') {
    return '/clients'
  }

  if (!hasCompletedBodyProfile(user)) {
    return '/onboarding/body'
  }

  return '/dashboard'
}
