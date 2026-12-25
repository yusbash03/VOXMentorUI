import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Building2, Clock, GraduationCap, Search, Trash2, TrendingUp, UserPlus, Users } from 'lucide-react'
import { useMemo, useState } from 'react'
import { SkillRadar, WeeklyTrend } from '@/components/charts/Charts'
import { PageHeader } from '@/components/PageHeader'
import { StatCard } from '@/components/StatCard'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, Dialog, EmptyState, ErrorState, Progress, Skeleton } from '@/components/ui/feedback'
import { Field, Input, Select } from '@/components/ui/input'
import { toast } from '@/components/ui/toast'
import { institutionApi } from '@/services/api'
import { ApiError, errorMessage } from '@/services/http'
import type { OrganizationRole, Student } from '@/types/api'
import { formatDate, formatMinutes, formatRelative, formatScore } from '@/utils/format'
import { modeLabels } from '@/utils/labels'

const roleVariant: Record<OrganizationRole, 'default' | 'muted' | 'primary'> = { Student: 'muted', Instructor: 'default', Admin: 'primary' }

function AddMemberDialog({ open, onClose, seatsLeft }: { open: boolean; onClose: () => void; seatsLeft: number }) {
  const qc = useQueryClient()
  const [form, setForm] = useState({ email: '', fullName: '', role: 'Student' as OrganizationRole })
  const [error, setError] = useState<string | null>(null)
  const m = useMutation({
    mutationFn: () => institutionApi.addStudent({ email: form.email.trim(), fullName: form.fullName.trim() || null, role: form.role }),
    onSuccess: (s) => {
      toast.success('Member added', `${s.fullName} now has access.`)
      void qc.invalidateQueries({ queryKey: ['institution'] })
      setForm({ email: '', fullName: '', role: 'Student' })
      onClose()
    },
    onError: (e) => setError(errorMessage(e)),
  })
  const close = () => { setError(null); onClose() }
  return (
    <Dialog open={open} onClose={close} title="Add a member"
      description="Existing VoxMentor users are added straight away. New email addresses receive an invitation link to set a password (valid for 7 days)."
      footer={<>
        <Button variant="outline" onClick={close}>Cancel</Button>
        <Button loading={m.isPending} disabled={!/^\S+@\S+\.\S+$/.test(form.email.trim())} onClick={() => { setError(null); m.mutate() }}><UserPlus />Add member</Button>
      </>}>
      <div className="space-y-4">
        {seatsLeft <= 0 && <Alert variant="warning">All seats are in use. Remove a member or contact us to add seats.</Alert>}
        {error && <Alert variant="danger">{error}</Alert>}
        <Field label="Email">{(p) => <Input {...p} type="email" autoComplete="off" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />}</Field>
        <Field label="Full name" optional hint="Used for new accounts only.">{(p) => <Input {...p} value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />}</Field>
        <Field label="Role">
          {(p) => (
            <Select {...p} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as OrganizationRole })}>
              <option value="Student">Student</option>
              <option value="Instructor">Instructor</option>
              <option value="Admin">Admin</option>
            </Select>
          )}
        </Field>
      </div>
    </Dialog>
  )
}

export function InstitutionPage() {
  const qc = useQueryClient()
  const overview = useQuery({ queryKey: ['institution', 'overview'], queryFn: institutionApi.overview })
  const students = useQuery({ queryKey: ['institution', 'students'], queryFn: institutionApi.students, enabled: overview.isSuccess })
  const [search, setSearch] = useState('')
  const [adding, setAdding] = useState(false)
  const [removing, setRemoving] = useState<Student | null>(null)

  const remove = useMutation({
    mutationFn: (userId: string) => institutionApi.removeStudent(userId),
    onSuccess: () => { toast.success('Member removed'); void qc.invalidateQueries({ queryKey: ['institution'] }); setRemoving(null) },
    onError: (e) => toast.error('Could not remove member', errorMessage(e)),
  })

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    const list = students.data ?? []
    return term ? list.filter((s) => s.fullName.toLowerCase().includes(term) || s.email.toLowerCase().includes(term)) : list
  }, [students.data, search])

  if (overview.error) {
    if (overview.error instanceof ApiError && (overview.error.status === 403 || overview.error.status === 404)) {
      return (
        <>
          <PageHeader eyebrow="Institution" title="Institution dashboard" />
          <EmptyState icon={Building2} title="You don't manage an institution yet"
            description="Institution dashboards are available to administrators of schools, universities and companies on the Institutional plan. Ask a platform administrator to set up your organisation." />
        </>
      )
    }
    return <ErrorState error={overview.error} onRetry={() => overview.refetch()} />
  }

  const o = overview.data
  const seatsLeft = o ? o.seatLimit - o.seatsUsed : 0
  const modeEntries = o ? Object.entries(o.sessionsByMode) : []
  const modeTotal = modeEntries.reduce((s, [, v]) => s + v, 0)

  return (
    <>
      <PageHeader eyebrow="Institution"
        title={o ? o.name : <Skeleton className="h-8 w-64" />}
        description={o ? <>{o.planCode ? <>Plan: <span className="font-medium text-foreground">{o.planCode}</span>{o.planRenewsAtUtc ? ` · renews ${formatDate(o.planRenewsAtUtc)}` : ''}</> : 'No active plan'}</> : undefined}
        actions={<Button onClick={() => setAdding(true)} disabled={!o}><UserPlus />Add member</Button>} />

      {o && (
        <Card className="mb-6 p-5">
          <div className="mb-2 flex items-baseline justify-between text-sm">
            <span className="font-medium">Seats</span>
            <span className="tabular-nums"><span className="font-display text-xl font-bold">{o.seatsUsed}</span> / {o.seatLimit} used</span>
          </div>
          <Progress value={o.seatsUsed} max={Math.max(1, o.seatLimit)} label="Seats used" indicatorClassName={seatsLeft <= 0 ? 'bg-danger' : seatsLeft <= Math.ceil(o.seatLimit * 0.1) ? 'bg-warning' : 'bg-primary'} />
        </Card>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {!o ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-[92px] rounded-xl" />) : (
          <>
            <StatCard icon={Users} label="Active students this week" value={o.activeStudentsThisWeek} />
            <StatCard icon={GraduationCap} label="Sessions this week" value={o.sessionsThisWeek} tone="violet" />
            <StatCard icon={Clock} label="Practice this week" value={formatMinutes(o.practiceMinutesThisWeek)} tone="warning" />
            <StatCard icon={TrendingUp} label="Average score" value={formatScore(o.averageScore)} tone="success" />
          </>
        )}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>Weekly practice</CardTitle><CardDescription>Total minutes across all members</CardDescription></CardHeader>
          <CardContent>
            {!o ? <Skeleton className="h-[240px]" /> : o.weekly.every((w) => w.minutes === 0) ? (
              <EmptyState icon={Clock} title="No practice yet" description="Activity appears once members complete sessions." />
            ) : <WeeklyTrend data={o.weekly.map((w) => ({ weekStart: w.weekStart, minutes: w.minutes, averageScore: w.averageScore }))} />}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Sessions by mode</CardTitle></CardHeader>
          <CardContent>
            {!o ? <Skeleton className="h-32" /> : modeEntries.length === 0 ? <p className="text-sm text-muted-foreground">No sessions yet.</p> : (
              <ul className="space-y-3">
                {modeEntries.map(([k, v]) => (
                  <li key={k} className="space-y-1">
                    <div className="flex justify-between text-sm"><span className="font-medium">{(modeLabels as Record<string, string>)[k] ?? k}</span><span className="tabular-nums text-muted-foreground">{v}</span></div>
                    <Progress value={v} max={Math.max(1, modeTotal)} label={k} />
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader><CardTitle>Skill averages</CardTitle><CardDescription>Average normalised score per skill across members</CardDescription></CardHeader>
        <CardContent>
          {!o ? <Skeleton className="h-[280px]" /> : o.skillAverages.length < 3 ? (
            <EmptyState icon={TrendingUp} title="Not enough assessed sessions" description="Skill averages appear once members have completed assessed sessions." />
          ) : <SkillRadar data={o.skillAverages} />}
        </CardContent>
      </Card>

      <Card className="mt-6">
        <CardHeader className="gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div><CardTitle>Members</CardTitle><CardDescription>Practice activity for everyone in your organisation.</CardDescription></div>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input aria-label="Search members" placeholder="Search name or email" className="pl-9 sm:w-64" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </CardHeader>
        <CardContent>
          {students.error ? <ErrorState error={students.error} onRetry={() => students.refetch()} />
            : students.isLoading || !o ? <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-11" />)}</div>
            : filtered.length === 0 ? (
              <EmptyState icon={Users} title={search ? 'No matching members' : 'No members yet'}
                description={search ? 'Try a different search.' : 'Add students and instructors to start tracking their progress.'}
                action={!search ? <Button size="sm" onClick={() => setAdding(true)}><UserPlus />Add member</Button> : undefined} />
            ) : (
              <div className="overflow-x-auto rounded-xl border">
                <table className="w-full min-w-[760px] text-sm">
                  <thead>
                    <tr className="bg-muted/60 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      <th scope="col" className="px-3 py-2.5">Member</th>
                      <th scope="col" className="px-3 py-2.5">Role</th>
                      <th scope="col" className="px-3 py-2.5">Sessions</th>
                      <th scope="col" className="px-3 py-2.5">Practice</th>
                      <th scope="col" className="px-3 py-2.5">Avg score</th>
                      <th scope="col" className="px-3 py-2.5">Latest</th>
                      <th scope="col" className="px-3 py-2.5">Last practice</th>
                      <th scope="col" className="px-3 py-2.5 text-right"><span className="sr-only">Actions</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((s) => (
                      <tr key={s.userId} className="border-t">
                        <td className="px-3 py-2.5"><p className="font-semibold">{s.fullName}</p><p className="text-xs text-muted-foreground">{s.email}</p></td>
                        <td className="px-3 py-2.5"><Badge variant={roleVariant[s.role]}>{s.role}</Badge></td>
                        <td className="px-3 py-2.5 tabular-nums">{s.sessions}</td>
                        <td className="px-3 py-2.5 tabular-nums">{formatMinutes(s.practiceMinutes)}</td>
                        <td className="px-3 py-2.5 tabular-nums">{formatScore(s.averageScore)}</td>
                        <td className="px-3 py-2.5 tabular-nums">{formatScore(s.latestScore)}</td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-muted-foreground">{formatRelative(s.lastPracticeUtc)}</td>
                        <td className="px-3 py-2.5 text-right">
                          <Button variant="ghost" size="icon-sm" aria-label={`Remove ${s.fullName}`} onClick={() => setRemoving(s)}><Trash2 className="text-danger" /></Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
        </CardContent>
      </Card>

      <AddMemberDialog open={adding} onClose={() => setAdding(false)} seatsLeft={seatsLeft} />
      <Dialog open={!!removing} onClose={() => setRemoving(null)} size="sm" title="Remove member?"
        description={removing ? `${removing.fullName} will lose access to the institution plan. Their account and personal practice history are kept.` : undefined}
        footer={<>
          <Button variant="outline" onClick={() => setRemoving(null)}>Cancel</Button>
          <Button variant="danger" loading={remove.isPending} onClick={() => removing && remove.mutate(removing.userId)}>Remove</Button>
        </>} />
    </>
  )
}
