import { useQuery } from '@tanstack/react-query'
import { ArrowRight, Clock, Flame, Lightbulb, Mic, Radio, ShieldAlert, Target, TrendingUp, Trophy } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ActivityBars } from '@/components/charts/Charts'
import { PageHeader } from '@/components/PageHeader'
import { AssessmentStatusBadge, ModeIcon } from '@/components/SessionBits'
import { StatCard } from '@/components/StatCard'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, EmptyState, ErrorState, Progress, Skeleton } from '@/components/ui/feedback'
import { qk, useDashboard, useMeta } from '@/hooks/queries'
import { authApi, learningApi } from '@/services/api'
import { errorMessage } from '@/services/http'
import { toast } from '@/components/ui/toast'
import { useAuthStore } from '@/stores/auth-store'
import { formatDuration, formatMinutes, formatRelative, formatScore, formatBand } from '@/utils/format'
import { modeLabels, skillLabel } from '@/utils/labels'

function practiceLink(mode: string, scenario: string | null) {
  const path = mode === 'Ielts' ? 'ielts' : mode === 'Interview' ? 'interview' : 'language'
  return `/practice/${path}${scenario ? `?scenario=${scenario}` : ''}`
}

function greeting() {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
}

export function DashboardPage() {
  const user = useAuthStore((s) => s.user)
  const { data, isLoading, error, refetch } = useDashboard()
  const { data: meta } = useMeta()
  const recs = useQuery({ queryKey: qk.recommendations, queryFn: learningApi.recommendations })

  if (error) return <ErrorState error={error} onRetry={() => refetch()} />

  return (
    <>
      <PageHeader
        eyebrow={greeting()}
        title={isLoading ? <Skeleton className="h-8 w-56" /> : `Welcome back, ${data!.firstName}`}
        description="Short, regular conversations build fluency fastest. Here's where you are this week."
        actions={<Link to="/practice" className={buttonVariants({ size: 'lg' })}><Mic />New session</Link>}
      />

      <div className="space-y-4">
        {data?.hasActiveSession && data.activeSessionId && (
          <Alert variant="warning" title="You have a session in progress"
            action={<Link to={`/session/${data.activeSessionId}`} className={buttonVariants({ size: 'sm' })}><Radio />Return to session</Link>}>
            Rejoin it or end it before starting a new one.
          </Alert>
        )}
        {user && !user.transcriptConsent && (
          <Alert variant="info" title="Consent needed before your first voice session"
            action={<Link to="/settings?tab=privacy" className={buttonVariants({ size: 'sm', variant: 'outline' })}>Review</Link>}>
            We need your permission to transcribe sessions so we can give you feedback.
          </Alert>
        )}
        {meta && !meta.realtimeAvailable && (
          <Alert variant="warning" title="Voice sessions are temporarily unavailable">
            The real-time voice service is not configured on this server. You can still review past sessions and progress.
          </Alert>
        )}
      </div>

      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {isLoading ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-[92px] rounded-xl" />) : (
          <>
            <StatCard icon={Flame} label="Current streak" value={`${data!.currentStreak} day${data!.currentStreak === 1 ? '' : 's'}`} hint={`Longest: ${data!.longestStreak} days`} tone="warning" />
            <StatCard icon={Clock} label="Practice time" value={formatMinutes(data!.totalPracticeMinutes)} hint="All time" />
            <StatCard icon={Trophy} label="Sessions completed" value={data!.completedSessions} tone="violet" />
            <StatCard icon={TrendingUp} label="Average score" value={formatScore(data!.averageScore)} hint="Across assessed sessions" tone="success" />
          </>
        )}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card className="overflow-hidden">
            <div className="bg-navy-gradient grid gap-4 p-6 text-white sm:grid-cols-[1fr_auto] sm:items-center">
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-violet-200">Recommended next</p>
                {isLoading ? <Skeleton className="h-6 w-64 bg-white/10" /> : (
                  <>
                    <h2 className="text-xl font-bold">{data!.nextPractice.title}</h2>
                    <p className="max-w-lg text-sm text-white/70">{data!.nextPractice.reason}</p>
                  </>
                )}
              </div>
              {data && (
                <Link to={practiceLink(data.nextPractice.mode, data.nextPractice.scenario)} className={buttonVariants({ variant: 'white', size: 'lg' })}>
                  Start <ArrowRight />
                </Link>
              )}
            </div>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <div>
                <CardTitle>This week</CardTitle>
                <CardDescription>Minutes of speaking practice per day</CardDescription>
              </div>
            </CardHeader>
            <CardContent>{isLoading ? <Skeleton className="h-[180px]" /> : <ActivityBars data={data!.thisWeek} />}</CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Recent sessions</CardTitle>
              <Link to="/history" className="text-sm font-semibold text-primary hover:underline">View all</Link>
            </CardHeader>
            <CardContent>
              {isLoading ? <div className="space-y-2">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-14" />)}</div>
                : data!.recentSessions.length === 0 ? (
                  <EmptyState icon={Mic} title="No sessions yet" description="Your first conversation takes less than a minute to set up."
                    action={<Link to="/practice" className={buttonVariants()}>Start practising</Link>} />
                ) : (
                  <ul className="divide-y">
                    {data!.recentSessions.map((s) => (
                      <li key={s.id}>
                        <Link to={`/sessions/${s.id}`} className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-3 transition-colors hover:bg-muted/60">
                          <ModeIcon mode={s.mode} />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold">{s.title}</p>
                            <p className="text-xs text-muted-foreground">{modeLabels[s.mode]} · {formatRelative(s.createdAtUtc)} · {formatDuration(s.durationSeconds)}</p>
                          </div>
                          <div className="flex flex-col items-end gap-1">
                            {s.assessmentStatus === 'Completed'
                              ? <span className="font-display text-lg font-bold tabular-nums">{s.bandScore !== null ? formatBand(s.bandScore) : formatScore(s.overallScore)}</span>
                              : <AssessmentStatusBadge status={s.assessmentStatus} />}
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Weekly allowance</CardTitle>
              <CardDescription>{user?.planTier} plan</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {isLoading ? <Skeleton className="h-10" /> : data!.weeklySessionLimit === null ? (
                <p className="text-sm text-muted-foreground"><span className="font-semibold text-foreground">{data!.sessionsUsedThisWeek}</span> sessions this week · unlimited</p>
              ) : (
                <>
                  <div className="flex items-baseline justify-between text-sm">
                    <span><span className="font-display text-2xl font-bold">{data!.sessionsUsedThisWeek}</span> / {data!.weeklySessionLimit} sessions</span>
                    <span className="text-xs text-muted-foreground">Resets Monday</span>
                  </div>
                  <Progress value={data!.sessionsUsedThisWeek} max={data!.weeklySessionLimit} label="Sessions used this week" />
                  {data!.sessionsUsedThisWeek >= data!.weeklySessionLimit && (
                    <Link to="/subscription" className={buttonVariants({ size: 'sm', className: 'w-full' })}>Upgrade for more sessions</Link>
                  )}
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Target className="size-4 text-primary" />Focus areas</CardTitle>
              <CardDescription>Your lowest-scoring skills recently</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? <Skeleton className="h-24" /> : data!.weakestAreas.length === 0 ? (
                <p className="text-sm text-muted-foreground">Complete an assessed session to see your skill profile.</p>
              ) : (
                <ul className="space-y-3">
                  {data!.weakestAreas.map((s) => (
                    <li key={s.skill} className="space-y-1.5">
                      <div className="flex justify-between text-sm"><span className="font-medium">{skillLabel(s.skill)}</span><span className="tabular-nums text-muted-foreground">{Math.round(s.score)}</span></div>
                      <Progress value={s.score} indicatorClassName={s.score < 50 ? 'bg-warning' : 'bg-primary'} label={skillLabel(s.skill)} />
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Lightbulb className="size-4 text-chart-2" />Personalised tips</CardTitle>
              <CardDescription>Patterns noticed across your sessions</CardDescription>
            </CardHeader>
            <CardContent>
              {recs.isLoading ? <Skeleton className="h-24" /> : !recs.data?.length ? (
                <p className="text-sm text-muted-foreground">Tips appear once we've seen a few of your conversations.</p>
              ) : (
                <ul className="space-y-3">
                  {recs.data.slice(0, 3).map((r) => (
                    <li key={r.id} className="rounded-lg border p-3">
                      <p className="text-sm font-semibold">{r.title}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">{r.detail}</p>
                      {r.suggestedMode && (
                        <Link to={practiceLink(r.suggestedMode, r.suggestedScenario)} className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
                          Practise this <ArrowRight className="size-3" />
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
          {user?.role === 'Learner' && !user.emailVerified && (
            <Card className="border-dashed p-4 text-sm">
              <div className="flex gap-3"><ShieldAlert className="size-4 shrink-0 text-warning" />
                <div><p className="font-semibold">Verify your email</p><p className="text-muted-foreground">Check your inbox for a verification link.</p>
                  <Button variant="link" size="sm" className="mt-1" onClick={() => authApi.resendVerification().then(() => toast.success('Verification email sent')).catch((e) => toast.error('Could not send email', errorMessage(e)))}>Resend email</Button>
                </div>
              </div>
            </Card>
          )}
        </div>
      </div>
    </>
  )
}
