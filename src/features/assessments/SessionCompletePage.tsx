import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowRight, CheckCircle2, Clock, FileText, Loader2, MessagesSquare, RefreshCw, Sparkles, TriangleAlert } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { ScoreRing } from '@/components/ScoreRing'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, ErrorState, PageLoader } from '@/components/ui/feedback'
import { toast } from '@/components/ui/toast'
import { qk } from '@/hooks/queries'
import { sessionsApi } from '@/services/api'
import { errorMessage } from '@/services/http'
import { formatDuration } from '@/utils/format'
import { modeLabels } from '@/utils/labels'
import { useAssessment } from './useAssessmentPolling'

export function SessionCompletePage() {
  const { id = '' } = useParams()
  const queryClient = useQueryClient()
  const session = useQuery({ queryKey: qk.session(id), queryFn: () => sessionsApi.get(id) })
  const transcripts = useQuery({ queryKey: qk.transcripts(id), queryFn: () => sessionsApi.transcripts(id) })
  const assessment = useAssessment(id, session.data?.status === 'Completed')
  const retry = useMutation({
    mutationFn: () => sessionsApi.retryAssessment(id),
    onSuccess: (a) => queryClient.setQueryData(qk.assessment(id), a),
    onError: (e) => toast.error('Could not retry', errorMessage(e)),
  })

  if (session.isLoading) return <PageLoader />
  if (session.error) return <ErrorState error={session.error} onRetry={() => session.refetch()} />
  const s = session.data!
  const userTurns = transcripts.data?.filter((t) => t.speaker === 'User').length ?? 0
  const a = assessment.data
  const isIelts = s.mode === 'Ielts'

  if (s.status === 'Failed' || s.status === 'Cancelled') {
    return (
      <div className="mx-auto max-w-xl space-y-6 py-10 text-center">
        <TriangleAlert className="mx-auto size-10 text-warning" />
        <h1 className="text-2xl font-bold">This session didn't start properly</h1>
        <p className="text-muted-foreground">{s.failureReason ?? 'The AI partner could not be started.'} Failed sessions don't count towards your weekly allowance.</p>
        <Link to="/practice" className={buttonVariants({ size: 'lg' })}>Try again</Link>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="space-y-3 pt-2 text-center">
        <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-success-soft"><CheckCircle2 className="size-7 text-success" /></div>
        <h1 className="text-3xl font-bold">Session complete</h1>
        <p className="text-muted-foreground">{s.title} · {modeLabels[s.mode]}</p>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {[
          { icon: Clock, label: 'Duration', value: formatDuration(s.durationSeconds) },
          { icon: MessagesSquare, label: 'Your turns', value: transcripts.isLoading ? '…' : userTurns },
          { icon: FileText, label: 'Transcript lines', value: transcripts.isLoading ? '…' : transcripts.data?.length ?? 0 },
        ].map(({ icon: Icon, label, value }) => (
          <Card key={label} className="p-4 text-center">
            <Icon className="mx-auto mb-1 size-4 text-muted-foreground" />
            <p className="font-display text-xl font-bold tabular-nums">{value}</p>
            <p className="text-xs text-muted-foreground">{label}</p>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><Sparkles className="size-4 text-chart-2" />Your feedback report</CardTitle></CardHeader>
        <CardContent>
          {!a || a.status === 'Pending' || a.status === 'Processing' ? (
            <div className="flex flex-col items-center gap-3 py-8 text-center" role="status">
              <Loader2 className="size-8 animate-spin text-primary" />
              <p className="font-semibold">{a?.status === 'Processing' ? 'Analysing your conversation…' : 'Your report is queued…'}</p>
              <p className="max-w-sm text-sm text-muted-foreground">We're scoring what you actually said against the {modeLabels[s.mode]} rubric. This usually takes 10–30 seconds.</p>
            </div>
          ) : a.status === 'Skipped' ? (
            <Alert variant="info" title="Not enough speech to score">
              {a.error ?? 'This conversation was too short for a reliable assessment.'} Try speaking for a few minutes next time — your transcript is still saved.
            </Alert>
          ) : a.status === 'Failed' ? (
            <Alert variant="danger" title="We couldn't generate your report"
              action={<Button size="sm" variant="outline" loading={retry.isPending} onClick={() => retry.mutate()}><RefreshCw />Retry</Button>}>
              {a.error ?? 'The AI service had a problem.'}
            </Alert>
          ) : (
            <div className="grid items-center gap-6 sm:grid-cols-[auto_1fr]">
              <ScoreRing value={isIelts ? a.bandScore : a.overallScore} max={isIelts ? 9 : 100} sublabel={isIelts ? 'Practice band' : 'Overall'} className="mx-auto" />
              <div className="space-y-3">
                <p className="text-sm leading-relaxed">{a.summary}</p>
                <div className="flex flex-wrap gap-2">
                  {a.metrics.map((m) => (
                    <span key={m.key} className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium">{m.label}: <span className="tabular-nums">{m.maxScore === 9 ? m.score.toFixed(1) : m.score}</span>/{m.maxScore}</span>
                  ))}
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
        <Link to={`/sessions/${id}`} className={buttonVariants({ size: 'lg' })}>View full report<ArrowRight /></Link>
        <Link to="/practice" className={buttonVariants({ size: 'lg', variant: 'outline' })}>Practise again</Link>
      </div>
    </div>
  )
}
