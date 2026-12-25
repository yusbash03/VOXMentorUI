import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useEffect, type ReactNode } from 'react'
import { Toaster } from '@/components/ui/toast'
import { ApiError } from '@/services/http'
import { useAuthStore } from '@/stores/auth-store'
import { useUiStore } from '@/stores/ui-store'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      // Never retry client errors (401/403/404/validation); retry transient failures twice.
      retry: (count, err) => !(err instanceof ApiError && err.status >= 400 && err.status < 500) && count < 2,
    },
    mutations: { retry: false },
  },
})

export function AppProviders({ children }: { children: ReactNode }) {
  const restore = useAuthStore((s) => s.restore)
  const initTheme = useUiStore((s) => s.init)
  useEffect(() => { initTheme(); void restore() }, [initTheme, restore])
  // Drop cached data from the previous user on sign-out.
  useEffect(() => useAuthStore.subscribe((s, prev) => { if (prev.user && !s.user) queryClient.clear() }), [])
  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <Toaster />
    </QueryClientProvider>
  )
}
