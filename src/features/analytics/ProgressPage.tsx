import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { BarChart3, CheckCircle2, Flame, Lock, Plus, Target, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ScoreTrend, SkillLines, SkillRadar, WeeklyTrend } from '@/components/charts/Charts'
import { PageHeader } from '@/components/PageHeader'
import { StatCard } from '@/components/StatCard'
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, EmptyState, ErrorState, Progress, Skeleton } from '@/components/ui/feedback'
import { Field, Input, Select } from '@/components/ui/input'
import { Tabs } from '@/components/ui/tabs'
import { toast } from '@/components/ui/toast'
import { qk } from '@/hooks/queries'
import { analyticsApi, learningApi } from '@/services/api'
import { errorMessage } from '@/services/http'
import { cn } from '@/utils/cn'
import { formatDate } from '@/utils/format'
import { modeLabels, skillLabel, skillLabels } from '@/utils/labels'

function PracticeCalendar({ days }: { days: string[] }) {
  const set = new Set(days)
  const cells = Array.from({ length: 84 }).map((_, i) => {
    const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (83 - i))
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    return { key, active: set.has(key), label: d.toLocaleDateString() }
  })
  return (
    <div className="grid grid-flow-col grid-rows-7 gap-1" role="img" aria-label={`${days.length} practice days in the last 12 weeks`}>
      {cells.map((c) => <span key={c.key} title={c.label} className={cn('size-3.5 rounded-[3px]', c.active ? 'bg-primary' : 'bg-muted')} />)}
    </div>
  )
}

export function ProgressPage() {
  const [weeks, setWeeks] = useState<'4' | '12' | '26'>('12')
  const progress = useQuery({ queryKey: qk.progress(Number(weeks)), queryFn: () => analyticsApi.progress(Number(weeks)) })
  const p = progress.data

  return (
    <>
      <PageHeader title="Learning progress" description="How your speaking is developing across sessions."
        actions={<Tabs value={weeks} onChange={setWeeks} items={[{ value: '4', label: '4 weeks' }, { value: '12', label: '12 weeks' }, { value: '26', label: '6 months' }]} />} />
      {progress.error ? <ErrorState error={progress.error} onRetry={() => progress.refetch()} /> : (
        <div className="space-y-6">
          {p && !p.detailedAnalytics && (
            <Card className="flex flex-col gap-3 border-dashed p-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="flex items-center gap-2 text-sm"><Lock className="size-4 text-muted-foreground" />Free plan shows the last 4 weeks. Upgrade for long-term trends and per-skill history.</p>
              <Link to="/subscription" className={buttonVariants({ size: 'sm' })}>Upgrade</Link>
            </Card>
          )}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {progress.isLoading ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-[92px] rounded-xl" />) : (
              <>
                <StatCard icon={Flame} label="Current streak" value={`${p!.currentStreak} days`} hint={`Longest ${p!.longestStreak}`} tone="warning" />
                <StatCard icon={BarChart3} label="Assessed sessions" value={p!.scoreHistory.length} />
                <StatCard icon={Target} label="Skills tracked" value={p!.skills.length} tone="violet" />
                <StatCard icon={CheckCircle2} label="Practice days" value={p!.practiceDays.length} tone="success" />
              </>
            )}
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader><CardTitle>Score trend</CardTitle><CardDescription>Overall score per assessed session (0–100; IELTS bands are converted)</CardDescription></CardHeader>
              <CardContent>
                {progress.isLoading ? <Skeleton className="h-60" /> : p!.scoreHistory.length < 2 ? (
                  <EmptyState icon={BarChart3} title="Not enough data yet" description="Complete at least two assessed sessions to see your trend." />
                ) : <ScoreTrend data={p!.scoreHistory} />}
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>Skill profile</CardTitle><CardDescription>Average per skill</CardDescription></CardHeader>
              <CardContent>
                {progress.isLoading ? <Skeleton className="h-60" /> : p!.skills.length < 3 ? (
                  <p className="py-10 text-center text-sm text-muted-foreground">Your skill profile appears after a few assessed sessions.</p>
                ) : <SkillRadar data={p!.skills} height={260} />}
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader><CardTitle>Practice time per week</CardTitle></CardHeader>
              <CardContent>{progress.isLoading ? <Skeleton className="h-60" /> : <WeeklyTrend data={p!.weekly} />}</CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>Skills: change over time</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {progress.isLoading ? <Skeleton className="h-40" /> : p!.skills.length === 0 ? <p className="text-sm text-muted-foreground">No skill scores yet.</p> : p!.skills.map((s) => (
                  <div key={s.skill} className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium">{skillLabel(s.skill)}</span>
                      <span className="flex items-center gap-2 tabular-nums">
                        {s.change !== null && <span className={cn('text-xs font-semibold', s.change > 0 ? 'text-success' : s.change < 0 ? 'text-danger' : 'text-muted-foreground')}>{s.change > 0 ? '+' : ''}{Math.round(s.change)}</span>}
                        {Math.round(s.score)}
                      </span>
                    </div>
                    <Progress value={s.score} label={skillLabel(s.skill)} />
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          {p?.detailedAnalytics && p.skillSeries.length > 0 && (
            <Card>
              <CardHeader><CardTitle>Skill history</CardTitle></CardHeader>
              <CardContent><SkillLines series={p.skillSeries} /></CardContent>
            </Card>
          )}

          <div className="grid gap-6 lg:grid-cols-3">
            <Card>
              <CardHeader><CardTitle>Practice calendar</CardTitle><CardDescription>Last 12 weeks</CardDescription></CardHeader>
              <CardContent className="overflow-x-auto">{p ? <PracticeCalendar days={p.practiceDays} /> : <Skeleton className="h-28" />}</CardContent>
              {p && Object.keys(p.sessionsByMode).length > 0 && (
                <CardContent className="flex flex-wrap gap-2 pt-0">
                  {Object.entries(p.sessionsByMode).map(([m, n]) => <Badge key={m} variant="muted">{modeLabels[m as keyof typeof modeLabels] ?? m}: {n}</Badge>)}
                </CardContent>
              )}
            </Card>
            <Recommendations />
            <Goals />
          </div>
        </div>
      )}
    </>
  )
}

function Recommendations() {
  const qc = useQueryClient()
  const { data, isLoading } = useQuery({ queryKey: qk.recommendations, queryFn: learningApi.recommendations })
  const dismiss = useMutation({
    mutationFn: learningApi.dismiss,
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.recommendations }),
    onError: (e) => toast.error('Could not dismiss', errorMessage(e)),
  })
  return (
    <Card>
      <CardHeader><CardTitle>Recurring patterns</CardTitle><CardDescription>Weaknesses seen across several sessions</CardDescription></CardHeader>
      <CardContent className="space-y-3">
        {isLoading ? <Skeleton className="h-32" /> : !data?.length ? <p className="text-sm text-muted-foreground">No recurring issues detected yet. Keep practising!</p> : data.map((r) => (
          <div key={r.id} className="rounded-lg border p-3">
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm font-semibold">{r.title}</p>
              <button onClick={() => dismiss.mutate(r.id)} className="cursor-pointer text-muted-foreground hover:text-foreground" aria-label={`Dismiss ${r.title}`}><X className="size-4" /></button>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{r.detail}</p>
            {r.occurrences > 1 && <Badge variant="warning" className="mt-2">Seen in {r.occurrences} sessions</Badge>}
          </div>
        ))}
      </CardContent>
    </Card>
  )
}

function Goals() {
  const qc = useQueryClient()
  const { data, isLoading } = useQuery({ queryKey: qk.goals, queryFn: learningApi.goals })
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ title: '', skill: '', targetScore: '', targetDate: '' })
  const create = useMutation({
    mutationFn: () => learningApi.createGoal({
      title: form.title.trim(), skill: form.skill || null,
      targetScore: form.targetScore ? Number(form.targetScore) : null, targetDate: form.targetDate || null,
    }),
    onSuccess: () => { setOpen(false); setForm({ title: '', skill: '', targetScore: '', targetDate: '' }); void qc.invalidateQueries({ queryKey: qk.goals }); toast.success('Goal added') },
    onError: (e) => toast.error('Could not add goal', errorMessage(e)),
  })
  const update = useMutation({
    mutationFn: (g: NonNullable<typeof data>[number]) => learningApi.updateGoal(g.id, { title: g.title, description: g.description, skill: g.skill, targetScore: g.targetScore, targetDate: g.targetDate, status: 'Achieved' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.goals }),
  })
  const remove = useMutation({ mutationFn: learningApi.deleteGoal, onSuccess: () => qc.invalidateQueries({ queryKey: qk.goals }) })

  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between">
        <div><CardTitle>Goals</CardTitle><CardDescription>Targets you set for yourself</CardDescription></div>
        <Button size="sm" variant="outline" onClick={() => setOpen(true)}><Plus />Add</Button>
      </CardHeader>
      <CardContent className="space-y-3">
        {isLoading ? <Skeleton className="h-32" /> : !data?.filter((g) => g.status !== 'Archived').length ? (
          <p className="text-sm text-muted-foreground">Set a goal like “Reach 70 in grammar by June”.</p>
        ) : data.filter((g) => g.status !== 'Archived').map((g) => (
          <div key={g.id} className="space-y-2 rounded-lg border p-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className={cn('text-sm font-semibold', g.status === 'Achieved' && 'text-success')}>{g.status === 'Achieved' && '✓ '}{g.title}</p>
                <p className="text-xs text-muted-foreground">{g.skill ? skillLabel(g.skill) : 'General'}{g.targetDate ? ` · by ${formatDate(g.targetDate)}` : ''}</p>
              </div>
              <div className="flex gap-1">
                {g.status === 'Active' && <Button variant="ghost" size="icon-sm" onClick={() => update.mutate(g)} aria-label="Mark achieved"><CheckCircle2 /></Button>}
                <Button variant="ghost" size="icon-sm" onClick={() => remove.mutate(g.id)} aria-label="Delete goal"><Trash2 /></Button>
              </div>
            </div>
            {g.targetScore !== null && g.currentScore !== null && (
              <div className="flex items-center gap-2">
                <Progress value={g.currentScore} max={g.targetScore} label="Goal progress" />
                <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{Math.round(g.currentScore)}/{g.targetScore}</span>
              </div>
            )}
          </div>
        ))}
      </CardContent>
      <Dialog open={open} onClose={() => setOpen(false)} title="New goal"
        footer={<><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button loading={create.isPending} disabled={form.title.trim().length < 3} onClick={() => create.mutate()}>Save goal</Button></>}>
        <div className="space-y-4">
          <Field label="Goal">{(p) => <Input {...p} value={form.title} maxLength={200} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Speak for 2 minutes without long pauses" />}</Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Skill" optional>{(p) => (
              <Select {...p} value={form.skill} onChange={(e) => setForm({ ...form, skill: e.target.value })}>
                <option value="">General</option>
                {Object.keys(skillLabels).filter((k) => k !== 'pronunciation').map((k) => <option key={k} value={k}>{skillLabel(k)}</option>)}
              </Select>
            )}</Field>
            <Field label="Target score" optional>{(p) => <Input {...p} type="number" min={1} max={100} value={form.targetScore} onChange={(e) => setForm({ ...form, targetScore: e.target.value })} />}</Field>
            <Field label="Target date" optional>{(p) => <Input {...p} type="date" value={form.targetDate} onChange={(e) => setForm({ ...form, targetDate: e.target.value })} />}</Field>
          </div>
        </div>
      </Dialog>
    </Card>
  )
}
