import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight, History, Mic } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '@/components/PageHeader'
import { AssessmentStatusBadge, ModeIcon, SessionStatusBadge } from '@/components/SessionBits'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/feedback'
import { Tabs } from '@/components/ui/tabs'
import { qk } from '@/hooks/queries'
import { sessionsApi } from '@/services/api'
import type { PracticeMode } from '@/types/api'
import { formatBand, formatDateTime, formatDuration, formatScore } from '@/utils/format'
import { modeLabels } from '@/utils/labels'

type Filter = 'all' | PracticeMode

export function SessionHistoryPage() {
  const [page, setPage] = useState(1)
  const [filter, setFilter] = useState<Filter>('all')
  const mode = filter === 'all' ? undefined : filter
  const { data, isLoading, error, refetch, isFetching } = useQuery({
    queryKey: qk.sessions(page, mode),
    queryFn: () => sessionsApi.list({ page, pageSize: 15, mode }),
    placeholderData: keepPreviousData,
  })

  return (
    <>
      <PageHeader title="Session history" description="Every conversation, with its transcript and feedback report." />
      <Tabs className="mb-4" value={filter} onChange={(v) => { setFilter(v); setPage(1) }} items={[
        { value: 'all', label: 'All' },
        { value: 'Language', label: 'Language' },
        { value: 'Ielts', label: 'IELTS' },
        { value: 'Interview', label: 'Interview' },
      ]} />
      {error ? <ErrorState error={error} onRetry={() => refetch()} /> : (
        <Card className="overflow-hidden">
          {isLoading ? (
            <div className="space-y-2 p-4">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-14" />)}</div>
          ) : !data?.items.length ? (
            <EmptyState className="m-4 border-0" icon={filter === 'all' ? Mic : History} title={filter === 'all' ? 'No sessions yet' : `No ${modeLabels[filter as PracticeMode]} sessions yet`}
              description="Your completed conversations will appear here." action={<Link to="/practice" className={buttonVariants()}>Start a session</Link>} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-semibold">Session</th>
                    <th scope="col" className="hidden px-4 py-3 font-semibold md:table-cell">Date</th>
                    <th scope="col" className="hidden px-4 py-3 font-semibold sm:table-cell">Duration</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                    <th scope="col" className="px-4 py-3 text-right font-semibold">Score</th>
                  </tr>
                </thead>
                <tbody className={isFetching ? 'opacity-70' : undefined}>
                  {data.items.map((s) => (
                    <tr key={s.id} className="border-b last:border-0 hover:bg-muted/40">
                      <td className="px-4 py-3">
                        <Link to={s.status === 'Active' || s.status === 'Starting' ? `/session/${s.id}` : `/sessions/${s.id}`} className="flex items-center gap-3 font-semibold hover:text-primary">
                          <ModeIcon mode={s.mode} />
                          <span className="min-w-0"><span className="block truncate">{s.title}</span><span className="block text-xs font-normal text-muted-foreground md:hidden">{formatDateTime(s.createdAtUtc)}</span></span>
                        </Link>
                      </td>
                      <td className="hidden px-4 py-3 text-muted-foreground md:table-cell">{formatDateTime(s.createdAtUtc)}</td>
                      <td className="hidden px-4 py-3 tabular-nums text-muted-foreground sm:table-cell">{formatDuration(s.durationSeconds)}</td>
                      <td className="px-4 py-3">{s.status === 'Completed' ? <AssessmentStatusBadge status={s.assessmentStatus} /> : <SessionStatusBadge status={s.status} />}</td>
                      <td className="px-4 py-3 text-right font-display text-base font-bold tabular-nums">
                        {s.assessmentStatus === 'Completed' ? (s.bandScore !== null ? formatBand(s.bandScore) : formatScore(s.overallScore)) : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {data && data.totalPages > 1 && (
            <div className="flex items-center justify-between border-t px-4 py-3 text-sm">
              <span className="text-muted-foreground">Page {data.page} of {data.totalPages} · {data.totalCount} sessions</span>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}><ChevronLeft />Previous</Button>
                <Button variant="outline" size="sm" disabled={page >= data.totalPages} onClick={() => setPage((p) => p + 1)}>Next<ChevronRight /></Button>
              </div>
            </div>
          )}
        </Card>
      )}
    </>
  )
}
