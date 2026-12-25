import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { PageLoader } from '@/components/ui/feedback'
import { useAuthStore } from '@/stores/auth-store'
import type { UserRole } from '@/types/api'

/** Requires a signed-in user; waits for session restoration before deciding. */
export function RequireAuth({ children, allowIncompleteOnboarding = false }: { children: ReactNode; allowIncompleteOnboarding?: boolean }) {
  const { status, user } = useAuthStore()
  const location = useLocation()
  if (status === 'idle' || status === 'restoring') return <PageLoader label="Restoring your session…" />
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} replace />
  if (!allowIncompleteOnboarding && !user.onboardingCompleted && user.role === 'Learner') return <Navigate to="/onboarding" replace />
  return <>{children}</>
}

export function RequireRole({ roles, children }: { roles: UserRole[]; children: ReactNode }) {
  const user = useAuthStore((s) => s.user)
  if (!user || !roles.includes(user.role)) return <Navigate to="/dashboard" replace />
  return <>{children}</>
}

/** Sends signed-in users away from login/register. */
export function GuestOnly({ children }: { children: ReactNode }) {
  const { status, user } = useAuthStore()
  if (status === 'idle' || status === 'restoring') return <PageLoader />
  if (user) return <Navigate to={user.onboardingCompleted || user.role !== 'Learner' ? '/dashboard' : '/onboarding'} replace />
  return <>{children}</>
}
