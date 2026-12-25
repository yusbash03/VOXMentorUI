import { useQuery } from '@tanstack/react-query'
import { qk } from '@/hooks/queries'
import { sessionsApi } from '@/services/api'
import type { Assessment } from '@/types/api'

const terminal = new Set(['Completed', 'Failed', 'Skipped'])

/** Polls the real assessment status until the background job finishes. */
export function useAssessment(sessionId: string, enabled = true) {
  return useQuery({
    queryKey: qk.assessment(sessionId),
    queryFn: () => sessionsApi.assessment(sessionId),
    enabled,
    refetchInterval: (q) => {
      const a = q.state.data as Assessment | undefined
      return a && terminal.has(a.status) ? false : 3000
    },
  })
}
