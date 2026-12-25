import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft, ArrowRight, CheckCircle2, Dumbbell, Info, Lightbulb, ListChecks, Loader2, MessageSquareQuote, RefreshCw, Target, Trash2, TriangleAlert,
} from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { PageHeader } from '@/components/PageHeader'
import { ScoreRing } from '@/components/ScoreRing'
import { AssessmentStatusBadge, ModeIcon } from '@/components/SessionBits'
import { TranscriptPanel } from '@/features/session/TranscriptPanel'
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, Dialog, EmptyState, ErrorState, PageLoader, Progress } from '@/components/ui/feedback'
import { Tabs } from '@/components/ui/tabs'
import { toast } from '@/components/ui/toast'
import { qk } from '@/hooks/queries'
import { sessionsApi } from '@/services/api'
import { errorMessage } from '@/services/http'
import type { Assessment, Correction, Session, Transcript } from '@/types/api'
import { cn } from '@/utils/cn'
import { formatDateTime, formatDuration } from '@/utils/format'
import { modeLabels } from '@/utils/labels'
import { useAssessment } from './useAssessmentPolling'

type Tab = 'report' | 'transcript'

export function AssessmentReportPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [tab, setTab] = useState<Tab>('report')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const session = useQuery({ queryKey: qk.session(id), queryFn: () => sessionsApi.get(id) })
  const transcripts = useQuery({ queryKey: qk.transcripts(id), queryFn: () => sessionsApi.transcripts(id) })
  const assessment = useAssessment(id, session.data?.status === 'Completed')
  const retry = useMutation({
    mutationFn: () => sessionsApi.retryAssessment(id),
    onSuccess: (a) => queryClient.setQueryData(qk.assessment(id), a),
    onError: (e) => toast.error('Could not retry', errorMessage(e)),
  })
  const remove = useMutation({
    mutationFn: () => sessionsApi.remove(id),
    onSuccess: () => { toast.success('Session deleted'); void queryClient.invalidateQueries(); navigate('/history', { replace: true }) },
    onError: (e) => toast.error('Could not delete', errorMessage(e)),
  })

  if (session.isLoading) return <PageLoader />
  if (session.error) return <ErrorState error={session.error} onRetry={() => session.refetch()} />
  const s = session.data!
  const a = assessment.data

  if (s.status === 'Active' || s.status === 'Starting') {
    return (
      <EmptyState icon={Loader2} title="This session is still live" description="Return to the room to continue, or end it to get your report."
        action={<Link to={`/session/${id}`} className={buttonVariants()}>Return to session</Link>} />
    )
  }

  return (
    <>
      <Link to="/history" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" />Session history</Link>
      <PageHeader
        eyebrow={modeLabels[s.mode]}
        title={s.title}
        description={`${formatDateTime(s.createdAtUtc)} · ${formatDuration(s.durationSeconds)}`}
        actions={<>
          <Button variant="ghost" onClick={() => setConfirmDelete(true)}><Trash2 />Delete</Button>
          <Link to={`/practice/${s.mode === 'Ielts' ? 'ielts' : s.mode === 'Interview' ? 'interview' : 'language'}${s.scenario ? `?scenario=${s.scenario}` : ''}`} className={buttonVariants()}>Practise again</Link>
        </>}
      />
      <Tabs value={tab} onChange={setTab} className="mb-6" items={[
        { value: 'report', label: 'Feedback report' },
        { value: 'transcript', label: 'Transcript', badge: transcripts.data ? <Badge variant="muted">{transcripts.data.length}</Badge> : undefined },
      ]} />

      {tab === 'report' ? (
        s.status === 'Failed' ? (
          <Alert variant="warning" title="This session did not run">{s.failureReason ?? 'The AI partner could not be started.'}</Alert>
        ) : !a || a.status === 'Pending' || a.status === 'Processing' ? (
          <Card className="flex flex-col items-center gap-3 p-10 text-center" role="status">
            <Loader2 className="size-8 animate-spin text-primary" />
            <p className="font-semibold">Analysing your conversation…</p>
            <AssessmentStatusBadge status={a?.status ?? 'Pending'} />
          </Card>
        ) : a.status === 'Failed' ? (
          <Alert variant="danger" title="Report generation failed" action={<Button size="sm" variant="outline" loading={retry.isPending} onClick={() => retry.mutate()}><RefreshCw />Retry</Button>}>
            {a.error}
          </Alert>
        ) : a.status === 'Skipped' ? (
          <Alert variant="info" title="Not enough speech to score">{a.error ?? 'This session was too short for a reliable assessment.'}</Alert>
        ) : (
          <Report s={s} a={a} />
        )
      ) : (
        <TranscriptTab transcripts={transcripts.data} loading={transcripts.isLoading} error={transcripts.error} mode={s.mode} />
      )}

      <Dialog open={confirmDelete} onClose={() => setConfirmDelete(false)} title="Delete this session?" size="sm"
        description="The transcript and feedback report will be permanently deleted. This cannot be undone."
        footer={<>
          <Button variant="outline" onClick={() => setConfirmDelete(false)}>Cancel</Button>
          <Button variant="danger" loading={remove.isPending} onClick={() => remove.mutate()}>Delete</Button>
        </>} />
    </>
  )
}

function Report({ s, a }: { s: Session; a: Assessment }) {
  const isIelts = s.mode === 'Ielts'
  const model = a.details?.model
  const ind = a.details?.indicators
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <Card>
          <CardContent className="grid items-center gap-6 p-6 sm:grid-cols-[auto_1fr]">
            <ScoreRing value={isIelts ? a.bandScore : a.overallScore} max={isIelts ? 9 : 100} size={140} sublabel={isIelts ? 'Practice band' : 'Overall score'} className="mx-auto" />
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <ModeIcon mode={s.mode} className="size-7" />
                {model?.estimated_cefr && <Badge variant="primary">Estimated level: {model.estimated_cefr}</Badge>}
                {!a.advancedAvailable && <Badge variant="muted">Basic report</Badge>}
              </div>
              <p className="leading-relaxed">{a.summary}</p>
            </div>
          </CardContent>
          <div className="flex gap-2 border-t bg-muted/40 px-6 py-3 text-xs text-muted-foreground">
            <Info className="mt-0.5 size-3.5 shrink-0" />{a.disclaimer}
          </div>
        </Card>

        <Card>
          <CardHeader><CardTitle>Score breakdown</CardTitle><CardDescription>Each score is backed by quotes from what you said.</CardDescription></CardHeader>
          <CardContent className="space-y-5">
            {a.metrics.map((m) => (
              <div key={m.key} className="space-y-2">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="font-semibold">{m.label}</p>
                  <p className="font-display font-bold tabular-nums">{m.maxScore === 9 ? m.score.toFixed(1) : m.score}<span className="text-sm font-normal text-muted-foreground"> / {m.maxScore}</span></p>
                </div>
                <Progress value={m.normalised} label={m.label} indicatorClassName={m.normalised >= 75 ? 'bg-success' : m.normalised >= 50 ? 'bg-primary' : 'bg-warning'} />
                {m.comment && <p className="text-sm text-muted-foreground">{m.comment}</p>}
                {m.evidence.length > 0 && (
                  <ul className="space-y-1">
                    {m.evidence.map((e) => <li key={e} className="flex gap-2 text-sm italic text-foreground/80"><MessageSquareQuote className="mt-0.5 size-3.5 shrink-0 text-primary" />“{e}”</li>)}
                  </ul>
                )}
              </div>
            ))}
            {!a.pronunciationAssessed && (
              <p className="rounded-lg bg-muted p-3 text-xs text-muted-foreground">Pronunciation is not scored: this report is generated from a speech-to-text transcript, which does not contain phonetic information.</p>
            )}
          </CardContent>
        </Card>

        {a.corrections.length > 0 && (
          <Card>
            <CardHeader><CardTitle>Corrections</CardTitle><CardDescription>Things you said, and a more natural way to say them.</CardDescription></CardHeader>
            <CardContent><CorrectionList items={a.corrections} /></CardContent>
          </Card>
        )}

        {isIelts && model?.part_feedback?.length ? (
          <Card>
            <CardHeader><CardTitle>Part-by-part feedback</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {model.part_feedback.map((p) => (
                <div key={p.part} className="flex gap-3 rounded-lg border p-3">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-chart-2/15 text-sm font-bold text-chart-2">{p.part}</span>
                  <p className="text-sm">{p.comment}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        ) : null}

        {s.mode === 'Interview' && model?.question_feedback?.length ? (
          <Card>
            <CardHeader><CardTitle>Question-by-question</CardTitle><CardDescription>How each answer landed, and a stronger version.</CardDescription></CardHeader>
            <CardContent className="space-y-4">
              {model.question_feedback.map((q, i) => (
                <details key={i} className="group rounded-xl border p-4 [&_summary::-webkit-details-marker]:hidden" open={i === 0}>
                  <summary className="flex cursor-pointer items-start justify-between gap-3">
                    <span className="font-semibold">{q.question}</span>
                    {typeof q.score === 'number' && <Badge variant={q.score >= 7 ? 'success' : q.score >= 5 ? 'default' : 'warning'}>{q.score}/10</Badge>}
                  </summary>
                  <div className="mt-3 space-y-3 text-sm">
                    {q.star && (
                      <div className="flex flex-wrap gap-1.5">
                        {(['situation', 'task', 'action', 'result'] as const).map((k) => (
                          <span key={k} className={cn('rounded-full px-2 py-0.5 text-xs font-semibold capitalize', q.star![k] ? 'bg-success-soft text-success' : 'bg-muted text-muted-foreground line-through')}>{k}</span>
                        ))}
                      </div>
                    )}
                    {q.answer_summary && <p className="text-muted-foreground"><span className="font-medium text-foreground">Your answer: </span>{q.answer_summary}</p>}
                    {q.feedback && <p>{q.feedback}</p>}
                    {q.improved_answer && <p className="rounded-lg bg-accent/60 p-3"><span className="font-semibold text-accent-foreground">Stronger answer: </span>{q.improved_answer}</p>}
                  </div>
                </details>
              ))}
            </CardContent>
          </Card>
        ) : null}

        {model?.vocabulary_alternatives?.length ? (
          <Card>
            <CardHeader><CardTitle>Vocabulary upgrades</CardTitle></CardHeader>
            <CardContent>
              <ul className="divide-y">
                {model.vocabulary_alternatives.map((v, i) => (
                  <li key={i} className="flex flex-wrap items-center gap-2 py-2.5 text-sm">
                    <span className="rounded bg-muted px-1.5 py-0.5">{v.used}</span><ArrowRight className="size-3.5 text-muted-foreground" />
                    <span className="rounded bg-success-soft px-1.5 py-0.5 font-medium text-success">{v.better}</span>
                    {v.context && <span className="w-full text-xs text-muted-foreground">{v.context}</span>}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ) : null}
      </div>

      <div className="space-y-6">
        <ListCard icon={CheckCircle2} tone="text-success" title="Strengths" items={a.strengths} />
        <ListCard icon={TriangleAlert} tone="text-warning" title="To work on" items={a.weaknesses} />
        <ListCard icon={Target} tone="text-primary" title="Next objectives" items={a.nextObjectives} />
        <ListCard icon={Lightbulb} tone="text-chart-2" title="Recommendations" items={a.recommendations} />
        <ListCard icon={Dumbbell} tone="text-chart-3" title="Suggested exercises" items={a.suggestedExercises} />

        {s.mode === 'Interview' && model?.confidence_indicators?.length ? (
          <Card>
            <CardHeader>
              <CardTitle>Confidence indicators</CardTitle>
              <CardDescription>Observable signals in your wording — not a judgement of how you felt.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {model.confidence_indicators.map((c, i) => (
                <div key={i} className="text-sm">
                  <p className="font-semibold">{c.indicator}</p>
                  <p className="text-muted-foreground">{c.observation}</p>
                  {c.evidence && <p className="mt-1 italic text-foreground/80">“{c.evidence}”</p>}
                </div>
              ))}
            </CardContent>
          </Card>
        ) : null}

        {ind && (
          <Card>
            <CardHeader><CardTitle>Speaking indicators</CardTitle><CardDescription>Measured directly from your transcript.</CardDescription></CardHeader>
            <CardContent>
              <dl className="grid grid-cols-2 gap-3 text-sm">
                {[
                  ['Your turns', ind.userTurns],
                  ['Words spoken', ind.userWords],
                  ['Avg words / turn', ind.averageWordsPerTurn],
                  ['Unique words', ind.uniqueWordCount],
                  ['Filler words', ind.fillerWordCount],
                  ['Fillers / 100 words', ind.fillerWordsPer100],
                ].map(([k, v]) => (
                  <div key={k} className="rounded-lg bg-muted/60 p-2.5">
                    <dt className="text-xs text-muted-foreground">{k}</dt>
                    <dd className="font-display text-lg font-bold tabular-nums">{v}</dd>
                  </div>
                ))}
              </dl>
              {Object.keys(ind.topFillers).length > 0 && (
                <p className="mt-3 text-xs text-muted-foreground">Most used: {Object.entries(ind.topFillers).map(([w, n]) => `“${w}” ×${n}`).join(', ')}</p>
              )}
            </CardContent>
          </Card>
        )}
        {model?.next_interview_tips?.length ? <ListCard icon={ListChecks} tone="text-primary" title="Tips for your next interview" items={model.next_interview_tips} /> : null}
      </div>
    </div>
  )
}

function ListCard({ icon: Icon, tone, title, items }: { icon: typeof CheckCircle2; tone: string; title: string; items: string[] }) {
  if (!items.length) return null
  return (
    <Card>
      <CardHeader><CardTitle className="flex items-center gap-2"><Icon className={cn('size-4', tone)} />{title}</CardTitle></CardHeader>
      <CardContent>
        <ul className="space-y-2 text-sm">{items.map((i) => <li key={i} className="flex gap-2"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-muted-foreground/50" />{i}</li>)}</ul>
      </CardContent>
    </Card>
  )
}

export function CorrectionList({ items }: { items: Correction[] }) {
  return (
    <ul className="space-y-3">
      {items.map((c) => (
        <li key={c.id} className="rounded-xl border p-3.5">
          <div className="mb-1.5 flex items-center gap-2">
            <Badge variant="muted" className="capitalize">{c.category}</Badge>
            {c.origin === 'live' && <Badge variant="outline">During session</Badge>}
          </div>
          <p className="text-sm text-danger line-through decoration-danger/50">{c.original}</p>
          <p className="text-sm font-semibold text-success">{c.suggested}</p>
          {c.explanation && <p className="mt-1 text-xs text-muted-foreground">{c.explanation}</p>}
        </li>
      ))}
    </ul>
  )
}

function TranscriptTab({ transcripts, loading, error, mode }: { transcripts?: Transcript[]; loading: boolean; error: unknown; mode: Session['mode'] }) {
  if (loading) return <PageLoader />
  if (error) return <ErrorState error={error} />
  if (!transcripts?.length) return <EmptyState icon={MessageSquareQuote} title="No transcript" description="Nothing was transcribed for this session." />
  const corrections = transcripts.flatMap((t) => t.corrections)
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
      <Card className="p-5">
        <TranscriptPanel agentName={mode === 'Ielts' ? 'Examiner' : mode === 'Interview' ? 'Interviewer' : 'Tutor'}
          lines={transcripts.map((t) => ({ key: t.id, speaker: t.speaker, text: t.text, final: true, interrupted: t.interrupted }))} />
      </Card>
      <Card className="self-start">
        <CardHeader><CardTitle>Linked corrections</CardTitle><CardDescription>{corrections.length} found in your turns</CardDescription></CardHeader>
        <CardContent>{corrections.length ? <CorrectionList items={corrections} /> : <p className="text-sm text-muted-foreground">No corrections were linked to specific lines.</p>}</CardContent>
      </Card>
    </div>
  )
}
