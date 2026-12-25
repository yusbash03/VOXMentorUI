import { useQuery } from '@tanstack/react-query'
import { Sparkles } from 'lucide-react'
import { useSubscription } from '@/hooks/queries'
import { sessionsApi } from '@/services/api'

const POLL_MS = 10_000

/**
 * Live correction annotations (Premium). The backend analyses a throttled subset of the learner's
 * finalised turns in the background; this panel polls the saved transcript and surfaces the newest
 * corrections. It renders nothing on plans without live feedback, so nothing is implied that isn't produced.
 */
export function LiveTips({ sessionId, live }: { sessionId: string; live: boolean }) {
  const { data: sub } = useSubscription()
  const enabled = live && !!sub?.plan.liveFeedback
  const { data } = useQuery({
    queryKey: ['sessions', sessionId, 'live-tips'],
    queryFn: () => sessionsApi.transcripts(sessionId),
    enabled,
    refetchInterval: enabled ? POLL_MS : false,
    refetchIntervalInBackground: false,
  })
  if (!enabled) return null
  const tips = (data ?? []).flatMap((t) => t.corrections).filter((c) => c.origin === 'live').slice(-3).reverse()

  return (
    <div className="border-t border-white/10 p-4" aria-live="polite" aria-label="Live tips">
      <h3 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-violet-200">
        <Sparkles className="size-3.5" />Live tips
      </h3>
      {tips.length === 0 ? (
        <p className="text-xs text-white/40">Tips on your phrasing appear here as you talk.</p>
      ) : (
        <ul className="space-y-2">
          {tips.map((c) => (
            <li key={c.id} className="rounded-lg bg-white/5 p-2.5 text-xs">
              <p className="text-red-200/80 line-through decoration-red-300/40">{c.original}</p>
              <p className="font-semibold text-emerald-200">{c.suggested}</p>
              {c.explanation && <p className="mt-0.5 text-white/50">{c.explanation}</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
