import { useQuery } from '@tanstack/react-query'
import { analyticsApi, billingApi, metaApi, profileApi } from '@/services/api'

export const qk = {
  meta: ['meta'] as const,
  profile: ['profile'] as const,
  dashboard: ['dashboard'] as const,
  progress: (weeks: number) => ['progress', weeks] as const,
  subscription: ['subscription'] as const,
  plans: ['plans'] as const,
  billing: ['billing'] as const,
  sessions: (page: number, mode?: string) => ['sessions', page, mode ?? 'all'] as const,
  session: (id: string) => ['session', id] as const,
  transcripts: (id: string) => ['transcripts', id] as const,
  assessment: (id: string) => ['assessment', id] as const,
  recommendations: ['recommendations'] as const,
  goals: ['goals'] as const,
}

export const useMeta = () => useQuery({ queryKey: qk.meta, queryFn: metaApi.get, staleTime: 5 * 60_000 })
export const useProfile = () => useQuery({ queryKey: qk.profile, queryFn: profileApi.get })
export const useSubscription = () => useQuery({ queryKey: qk.subscription, queryFn: billingApi.status })
export const usePlans = () => useQuery({ queryKey: qk.plans, queryFn: billingApi.plans, staleTime: 10 * 60_000 })
export const useDashboard = () => useQuery({ queryKey: qk.dashboard, queryFn: analyticsApi.dashboard })
