import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Activity, AlertTriangle, Bot, Building2, CheckCircle2, ChevronLeft, ChevronRight, Clock, Cpu, Database, FileText, Gauge, Plus,
  Radio, Search, ShieldCheck, Unlock, Users, XCircle, Zap,
} from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { DailyUsageArea } from '@/components/charts/Charts'
import { PageHeader } from '@/components/PageHeader'
import { StatCard } from '@/components/StatCard'
import { SessionStatusBadge } from '@/components/SessionBits'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, Dialog, EmptyState, ErrorState, Skeleton } from '@/components/ui/feedback'
import { Field, Input, Select, Switch } from '@/components/ui/input'
import { Tabs } from '@/components/ui/tabs'
import { toast } from '@/components/ui/toast'
import { usePlans } from '@/hooks/queries'
import { adminApi } from '@/services/api'
import { errorMessage } from '@/services/http'
import { useAuthStore } from '@/stores/auth-store'
import type { AdminUser, Category, Paged, SessionStatus, UserRole } from '@/types/api'
import { formatDateTime, formatDuration, formatRelative } from '@/utils/format'
import { modeLabels } from '@/utils/labels'

type Tab = 'overview' | 'users' | 'sessions' | 'ai' | 'health' | 'orgs' | 'content'

const roles: UserRole[] = ['Learner', 'InstitutionAdmin', 'PlatformAdmin']
const roleLabels: Record<UserRole, string> = { Learner: 'Learner', InstitutionAdmin: 'Institution admin', PlatformAdmin: 'Platform admin' }
const statuses: SessionStatus[] = ['Created', 'Starting', 'Active', 'Ending', 'Completed', 'Failed', 'Cancelled']

function useDebounced<T>(value: T, ms = 350) {
  const [v, setV] = useState(value)
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t) }, [value, ms])
  return v
}

function TableWrap({ children }: { children: ReactNode }) {
  return <div className="overflow-x-auto rounded-xl border"><table className="w-full min-w-[640px] text-sm">{children}</table></div>
}
function Th({ children, className }: { children?: ReactNode; className?: string }) {
  return <th scope="col" className={`bg-muted/60 px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground ${className ?? ''}`}>{children}</th>
}
function Td({ children, className }: { children?: ReactNode; className?: string }) {
  return <td className={`border-t px-3 py-2.5 align-middle ${className ?? ''}`}>{children}</td>
}

function Pager<T>({ data, page, setPage }: { data: Paged<T> | undefined; page: number; setPage: (p: number) => void }) {
  if (!data || data.totalPages <= 1) return null
  return (
    <div className="flex items-center justify-between pt-3 text-sm text-muted-foreground">
      <span>{data.totalCount} total · page {data.page} of {data.totalPages}</span>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}><ChevronLeft />Previous</Button>
        <Button variant="outline" size="sm" disabled={page >= data.totalPages} onClick={() => setPage(page + 1)}>Next<ChevronRight /></Button>
      </div>
    </div>
  )
}

function TableSkeleton() {
  return <div className="space-y-2">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-11" />)}</div>
}

function Breakdown({ title, data }: { title: string; data: Record<string, number> }) {
  const entries = Object.entries(data)
  const total = entries.reduce((s, [, v]) => s + v, 0)
  return (
    <Card>
      <CardHeader><CardTitle>{title}</CardTitle></CardHeader>
      <CardContent>
        {entries.length === 0 ? <p className="text-sm text-muted-foreground">No data yet.</p> : (
          <ul className="space-y-3">
            {entries.sort((a, b) => b[1] - a[1]).map(([k, v]) => (
              <li key={k} className="space-y-1">
                <div className="flex justify-between text-sm"><span className="font-medium">{(modeLabels as Record<string, string>)[k] ?? k}</span><span className="tabular-nums text-muted-foreground">{v}</span></div>
                <div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${total ? (v / total) * 100 : 0}%` }} /></div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}

// ---------------------------------------------------------------- Overview
function OverviewTab() {
  const q = useQuery({ queryKey: ['admin', 'usage'], queryFn: adminApi.usage })
  if (q.error) return <ErrorState error={q.error} onRetry={() => q.refetch()} />
  if (q.isLoading || !q.data) return <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-[92px] rounded-xl" />)}</div>
  const d = q.data
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={Users} label="Total users" value={d.totalUsers} hint={`${d.newUsersThisWeek} new this week`} />
        <StatCard icon={Activity} label="Active this week" value={d.activeUsersThisWeek} tone="violet" />
        <StatCard icon={Radio} label="Live sessions" value={d.liveSessions} hint={`${d.sessionsToday} today`} tone="success" />
        <StatCard icon={Clock} label="Practice this week" value={`${d.practiceMinutesThisWeek} min`} hint={`${d.sessionsThisWeek} sessions · ${d.completedAssessmentsThisWeek} reports`} tone="warning" />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Sessions per day</CardTitle><CardDescription>Last 14 days</CardDescription></CardHeader>
          <CardContent>{d.daily.length ? <DailyUsageArea data={d.daily as unknown as Record<string, unknown>[]} dataKey="sessions" /> : <p className="text-sm text-muted-foreground">No sessions yet.</p>}</CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>New users per day</CardTitle><CardDescription>Last 14 days</CardDescription></CardHeader>
          <CardContent>{d.daily.length ? <DailyUsageArea data={d.daily as unknown as Record<string, unknown>[]} dataKey="newUsers" color="var(--chart-2)" /> : <p className="text-sm text-muted-foreground">No sign-ups yet.</p>}</CardContent>
        </Card>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Breakdown title="Sessions by mode" data={d.sessionsByMode} />
        <Breakdown title="Users by plan" data={d.usersByPlan} />
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- Users
function AssignPlanDialog({ user, onClose }: { user: AdminUser | null; onClose: () => void }) {
  const qc = useQueryClient()
  const plans = usePlans()
  const [planCode, setPlanCode] = useState('premium')
  const [months, setMonths] = useState(1)
  const m = useMutation({
    mutationFn: () => adminApi.assignPlan(user!.id, planCode, months),
    onSuccess: () => { toast.success('Plan assigned', `${user!.email} is now on ${planCode}.`); void qc.invalidateQueries({ queryKey: ['admin', 'users'] }); onClose() },
    onError: (e) => toast.error('Could not assign plan', errorMessage(e)),
  })
  return (
    <Dialog open={!!user} onClose={onClose} title="Assign plan" description={user ? `Grant a plan to ${user.fullName} (${user.email}). No payment is recorded.` : undefined}
      footer={<><Button variant="outline" onClick={onClose}>Cancel</Button><Button loading={m.isPending} onClick={() => m.mutate()}>Assign</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Plan">
          {(p) => (
            <Select {...p} value={planCode} onChange={(e) => setPlanCode(e.target.value)}>
              {(plans.data ?? []).map((pl) => <option key={pl.code} value={pl.code}>{pl.name}</option>)}
            </Select>
          )}
        </Field>
        <Field label="Duration (months)">
          {(p) => (
            <Select {...p} value={months} onChange={(e) => setMonths(Number(e.target.value))}>
              {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
            </Select>
          )}
        </Field>
      </div>
    </Dialog>
  )
}

function UsersTab() {
  const qc = useQueryClient()
  const me = useAuthStore((s) => s.user)
  const [search, setSearch] = useState('')
  const [role, setRole] = useState<UserRole | ''>('')
  const [page, setPage] = useState(1)
  const [planUser, setPlanUser] = useState<AdminUser | null>(null)
  const debounced = useDebounced(search)
  useEffect(() => setPage(1), [debounced, role])

  const q = useQuery({
    queryKey: ['admin', 'users', debounced, role, page],
    queryFn: () => adminApi.users({ search: debounced || undefined, role: role || undefined, page, pageSize: 25 }),
    placeholderData: (prev) => prev,
  })
  const setRoleM = useMutation({
    mutationFn: ({ id, r }: { id: string; r: UserRole }) => adminApi.setRole(id, r),
    onSuccess: () => { toast.success('Role updated'); void qc.invalidateQueries({ queryKey: ['admin', 'users'] }) },
    onError: (e) => toast.error('Could not change role', errorMessage(e)),
  })
  const unlockM = useMutation({
    mutationFn: (id: string) => adminApi.unlock(id),
    onSuccess: () => { toast.success('Account unlocked'); void qc.invalidateQueries({ queryKey: ['admin', 'users'] }) },
    onError: (e) => toast.error('Could not unlock', errorMessage(e)),
  })

  return (
    <Card>
      <CardHeader className="gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div><CardTitle>Users</CardTitle><CardDescription>Search, manage roles and plans.</CardDescription></div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input aria-label="Search users" placeholder="Search name or email" className="pl-9 sm:w-64" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <Select aria-label="Filter by role" value={role} onChange={(e) => setRole(e.target.value as UserRole | '')} className="sm:w-48">
            <option value="">All roles</option>
            {roles.map((r) => <option key={r} value={r}>{roleLabels[r]}</option>)}
          </Select>
        </div>
      </CardHeader>
      <CardContent>
        {q.error ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : q.isLoading ? <TableSkeleton /> : !q.data?.items.length ? (
          <EmptyState icon={Users} title="No users found" description="Try a different search or role filter." />
        ) : (
          <>
            <TableWrap>
              <thead><tr><Th>User</Th><Th>Role</Th><Th>Plan</Th><Th>Sessions</Th><Th>Last login</Th><Th className="text-right">Actions</Th></tr></thead>
              <tbody>
                {q.data.items.map((u) => {
                  const self = u.id === me?.id
                  return (
                    <tr key={u.id}>
                      <Td>
                        <p className="font-semibold">{u.fullName}{self && <span className="ml-1.5 text-xs font-normal text-muted-foreground">(you)</span>}</p>
                        <p className="text-xs text-muted-foreground">{u.email}{u.organizationName ? ` · ${u.organizationName}` : ''}</p>
                        <div className="mt-1 flex gap-1">
                          {!u.emailVerified && <Badge variant="muted">Unverified</Badge>}
                          {u.isLockedOut && <Badge variant="danger">Locked</Badge>}
                        </div>
                      </Td>
                      <Td>
                        <Select aria-label={`Role for ${u.email}`} value={u.role} disabled={self || setRoleM.isPending} className="h-9 w-44"
                          onChange={(e) => setRoleM.mutate({ id: u.id, r: e.target.value as UserRole })}>
                          {roles.map((r) => <option key={r} value={r}>{roleLabels[r]}</option>)}
                        </Select>
                      </Td>
                      <Td><Badge variant={u.planCode === 'free' ? 'muted' : 'default'}>{u.planCode}</Badge></Td>
                      <Td className="tabular-nums">{u.sessions}</Td>
                      <Td className="whitespace-nowrap text-muted-foreground">{formatRelative(u.lastLoginAtUtc)}</Td>
                      <Td className="text-right">
                        <div className="flex justify-end gap-2">
                          {u.isLockedOut && <Button size="sm" variant="outline" loading={unlockM.isPending && unlockM.variables === u.id} onClick={() => unlockM.mutate(u.id)}><Unlock />Unlock</Button>}
                          <Button size="sm" variant="outline" onClick={() => setPlanUser(u)}>Assign plan</Button>
                        </div>
                      </Td>
                    </tr>
                  )
                })}
              </tbody>
            </TableWrap>
            <Pager data={q.data} page={page} setPage={setPage} />
          </>
        )}
      </CardContent>
      <AssignPlanDialog user={planUser} onClose={() => setPlanUser(null)} />
    </Card>
  )
}

// ---------------------------------------------------------------- Sessions
function SessionsTab() {
  const [status, setStatus] = useState<SessionStatus | ''>('')
  const [page, setPage] = useState(1)
  useEffect(() => setPage(1), [status])
  const q = useQuery({
    queryKey: ['admin', 'sessions', status, page],
    queryFn: () => adminApi.sessions({ status: status || undefined, page, pageSize: 25 }),
    placeholderData: (prev) => prev,
  })
  return (
    <Card>
      <CardHeader className="gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div><CardTitle>Sessions</CardTitle><CardDescription>Metadata only. Transcripts are private to each learner.</CardDescription></div>
        <Select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value as SessionStatus | '')} className="sm:w-48">
          <option value="">All statuses</option>
          {statuses.map((s) => <option key={s} value={s}>{s}</option>)}
        </Select>
      </CardHeader>
      <CardContent>
        {q.error ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : q.isLoading ? <TableSkeleton /> : !q.data?.items.length ? (
          <EmptyState icon={Radio} title="No sessions" description="No sessions match this filter." />
        ) : (
          <>
            <TableWrap>
              <thead><tr><Th>Session</Th><Th>User</Th><Th>Status</Th><Th>Agent</Th><Th>Duration</Th><Th>Report</Th><Th>Started</Th></tr></thead>
              <tbody>
                {q.data.items.map((s) => (
                  <tr key={s.id}>
                    <Td>
                      <p className="font-semibold">{s.title}</p>
                      <p className="text-xs text-muted-foreground">{modeLabels[s.mode]}</p>
                      {(s.failureReason || s.agentError) && (
                        <p className="mt-1 max-w-xs text-xs text-danger">{s.failureReason}{s.failureReason && s.agentError ? ' · ' : ''}{s.agentError}</p>
                      )}
                    </Td>
                    <Td className="text-muted-foreground">{s.userEmail}</Td>
                    <Td><SessionStatusBadge status={s.status} /></Td>
                    <Td className="text-muted-foreground">{s.agentStatus ?? '—'}</Td>
                    <Td className="tabular-nums">{formatDuration(s.durationSeconds)}</Td>
                    <Td className="text-muted-foreground">{s.assessmentStatus ?? '—'}</Td>
                    <Td className="whitespace-nowrap text-muted-foreground">{formatDateTime(s.createdAtUtc)}</Td>
                  </tr>
                ))}
              </tbody>
            </TableWrap>
            <Pager data={q.data} page={page} setPage={setPage} />
          </>
        )}
      </CardContent>
    </Card>
  )
}

// ---------------------------------------------------------------- AI usage
function AiTab() {
  const [days, setDays] = useState(14)
  const q = useQuery({ queryKey: ['admin', 'ai', days], queryFn: () => adminApi.aiUsage(days) })
  if (q.error) return <ErrorState error={q.error} onRetry={() => q.refetch()} />
  if (q.isLoading || !q.data) return <TableSkeleton />
  const d = q.data
  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Select aria-label="Time range" value={days} onChange={(e) => setDays(Number(e.target.value))} className="w-40">
          {[7, 14, 30, 90].map((n) => <option key={n} value={n}>Last {n} days</option>)}
        </Select>
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={Bot} label="AI requests" value={d.requests} hint={`${d.failures} failed`} />
        <StatCard icon={CheckCircle2} label="Success rate" value={`${Math.round(d.successRate * 100)}%`} tone="success" />
        <StatCard icon={Cpu} label="Tokens" value={(d.promptTokens + d.completionTokens).toLocaleString()} hint={`${d.promptTokens.toLocaleString()} in · ${d.completionTokens.toLocaleString()} out`} tone="violet" />
        <StatCard icon={Gauge} label="Avg latency" value={`${Math.round(d.averageLatencyMs)} ms`} tone="warning" />
      </div>
      {d.requests === 0 ? <EmptyState icon={Bot} title="No AI calls in this period" description="Assessments and live feedback calls will appear here." /> : (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader><CardTitle>Requests per day</CardTitle></CardHeader>
            <CardContent><DailyUsageArea data={d.daily as unknown as Record<string, unknown>[]} dataKey="requests" /></CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>By purpose</CardTitle></CardHeader>
            <CardContent>
              <TableWrap>
                <thead><tr><Th>Purpose</Th><Th>Requests</Th><Th>Failures</Th><Th>Tokens</Th><Th>Avg latency</Th></tr></thead>
                <tbody>
                  {d.byPurpose.map((p) => (
                    <tr key={p.purpose}>
                      <Td className="font-medium">{p.purpose}</Td>
                      <Td className="tabular-nums">{p.requests}</Td>
                      <Td className={p.failures ? 'tabular-nums text-danger' : 'tabular-nums'}>{p.failures}</Td>
                      <Td className="tabular-nums">{p.tokens.toLocaleString()}</Td>
                      <Td className="tabular-nums">{Math.round(p.averageLatencyMs)} ms</Td>
                    </tr>
                  ))}
                </tbody>
              </TableWrap>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}

// ---------------------------------------------------------------- Health
function HealthRow({ icon: Icon, label, ok, okText = 'OK', badText = 'Not configured', detail }: {
  icon: typeof Database; label: string; ok: boolean; okText?: string; badText?: string; detail?: string
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border p-4">
      <div className="flex items-center gap-3">
        <span className="flex size-9 items-center justify-center rounded-lg bg-muted"><Icon className="size-4.5" /></span>
        <div><p className="text-sm font-semibold">{label}</p>{detail && <p className="text-xs text-muted-foreground">{detail}</p>}</div>
      </div>
      <Badge variant={ok ? 'success' : 'danger'}>{ok ? <CheckCircle2 /> : <XCircle />}{ok ? okText : badText}</Badge>
    </div>
  )
}

function HealthTab() {
  const q = useQuery({ queryKey: ['admin', 'health'], queryFn: adminApi.health, refetchInterval: 30_000 })
  if (q.error) return <ErrorState error={q.error} onRetry={() => q.refetch()} />
  if (q.isLoading || !q.data) return <TableSkeleton />
  const h = q.data
  return (
    <div className="space-y-6">
      {(!h.agoraConfigured || !h.llmConfigured) && (
        <Alert variant="warning" title="Some services are not configured">
          {!h.agoraConfigured && 'Voice sessions cannot start until Agora credentials are set. '}
          {!h.llmConfigured && 'Assessments cannot be generated until the LLM API key is set.'}
        </Alert>
      )}
      <div className="grid gap-3 md:grid-cols-3">
        <HealthRow icon={Database} label="Database" ok={h.database} okText="Reachable" badText="Unreachable" />
        <HealthRow icon={Radio} label="Agora Conversational AI" ok={h.agoraConfigured} detail="RTC, RTM and agent REST credentials" />
        <HealthRow icon={Bot} label="LLM provider" ok={h.llmConfigured} detail={h.llmProvider} />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard icon={Radio} label="Failed sessions (24h)" value={h.failedSessions24h} tone={h.failedSessions24h ? 'warning' : 'success'} />
        <StatCard icon={Zap} label="Failed AI calls (24h)" value={h.failedAiCalls24h} tone={h.failedAiCalls24h ? 'warning' : 'success'} />
        <StatCard icon={FileText} label="Failed reports (24h)" value={h.failedAssessments24h} tone={h.failedAssessments24h ? 'warning' : 'success'} />
      </div>
      <Card>
        <CardHeader><CardTitle>Recent errors</CardTitle></CardHeader>
        <CardContent>
          {h.recentErrors.length === 0 ? <EmptyState icon={ShieldCheck} title="No recent errors" description="Everything looks healthy." /> : (
            <ul className="divide-y">
              {h.recentErrors.map((e, i) => (
                <li key={i} className="flex gap-3 py-3 text-sm">
                  <AlertTriangle className="mt-0.5 size-4 shrink-0 text-danger" />
                  <div className="min-w-0 flex-1">
                    <p className="break-words">{e.message}</p>
                    <p className="text-xs text-muted-foreground">{e.source} · {formatDateTime(e.atUtc)}{e.sessionId ? ` · session ${e.sessionId.slice(0, 8)}` : ''}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

// ---------------------------------------------------------------- Organisations
function OrgsTab() {
  const qc = useQueryClient()
  const q = useQuery({ queryKey: ['admin', 'orgs'], queryFn: adminApi.organizations })
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ name: '', adminEmail: '', seatLimit: 25 })
  const [formError, setFormError] = useState<string | null>(null)
  const m = useMutation({
    mutationFn: () => adminApi.createOrganization({ name: form.name.trim(), adminEmail: form.adminEmail.trim(), seatLimit: form.seatLimit }),
    onSuccess: (org) => {
      toast.success('Organisation created', org.name)
      void qc.invalidateQueries({ queryKey: ['admin', 'orgs'] })
      setOpen(false); setForm({ name: '', adminEmail: '', seatLimit: 25 })
    },
    onError: (e) => setFormError(errorMessage(e)),
  })
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <div><CardTitle>Organisations</CardTitle><CardDescription>Schools, universities and companies on the institutional plan.</CardDescription></div>
        <Button size="sm" onClick={() => { setFormError(null); setOpen(true) }}><Plus />New organisation</Button>
      </CardHeader>
      <CardContent>
        {q.error ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : q.isLoading ? <TableSkeleton /> : !q.data?.length ? (
          <EmptyState icon={Building2} title="No organisations yet" description="Create one and assign an existing user as its administrator." />
        ) : (
          <TableWrap>
            <thead><tr><Th>Name</Th><Th>Slug</Th><Th>Seats</Th><Th>Plan</Th><Th>Created</Th></tr></thead>
            <tbody>
              {q.data.map((o) => (
                <tr key={o.id}>
                  <Td className="font-semibold">{o.name}</Td>
                  <Td className="text-muted-foreground">{o.slug}</Td>
                  <Td className="tabular-nums">{o.members} / {o.seatLimit}</Td>
                  <Td>{o.planCode ? <Badge>{o.planCode}</Badge> : <Badge variant="muted">None</Badge>}</Td>
                  <Td className="text-muted-foreground">{formatDateTime(o.createdAtUtc)}</Td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        )}
      </CardContent>
      <Dialog open={open} onClose={() => setOpen(false)} title="New organisation" description="The administrator must already have a VoxMentor account."
        footer={<>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button loading={m.isPending} disabled={!form.name.trim() || !form.adminEmail.trim() || form.seatLimit < 1} onClick={() => { setFormError(null); m.mutate() }}>Create</Button>
        </>}>
        <div className="space-y-4">
          {formError && <Alert variant="danger">{formError}</Alert>}
          <Field label="Organisation name">{(p) => <Input {...p} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />}</Field>
          <Field label="Administrator email" hint="An existing user who will manage this organisation.">
            {(p) => <Input {...p} type="email" value={form.adminEmail} onChange={(e) => setForm({ ...form, adminEmail: e.target.value })} />}
          </Field>
          <Field label="Seat limit">
            {(p) => <Input {...p} type="number" min={1} max={100000} value={form.seatLimit} onChange={(e) => setForm({ ...form, seatLimit: Number(e.target.value) })} />}
          </Field>
        </div>
      </Dialog>
    </Card>
  )
}

// ---------------------------------------------------------------- Content
function SettingRow({ k, value, description }: { k: string; value: string; description: string | null }) {
  const qc = useQueryClient()
  const [v, setV] = useState(value)
  useEffect(() => setV(value), [value])
  const m = useMutation({
    mutationFn: () => adminApi.updateSetting(k, v),
    onSuccess: () => { toast.success('Setting saved', k); void qc.invalidateQueries({ queryKey: ['admin', 'settings'] }) },
    onError: (e) => toast.error('Could not save setting', errorMessage(e)),
  })
  return (
    <li className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <p className="font-mono text-sm font-semibold">{k}</p>
        {description && <p className="text-xs text-muted-foreground">{description}</p>}
      </div>
      <div className="flex gap-2">
        <Input aria-label={`Value for ${k}`} value={v} onChange={(e) => setV(e.target.value)} className="sm:w-64" />
        <Button size="sm" variant="outline" className="h-10" disabled={v === value} loading={m.isPending} onClick={() => m.mutate()}>Save</Button>
      </div>
    </li>
  )
}

function ContentTab() {
  const qc = useQueryClient()
  const cats = useQuery({ queryKey: ['admin', 'categories'], queryFn: adminApi.categories })
  const settings = useQuery({ queryKey: ['admin', 'settings'], queryFn: adminApi.settings })
  const m = useMutation({
    mutationFn: (c: Category) => adminApi.updateCategory(c.id, { name: c.name, description: c.description, isEnabled: c.isEnabled, premiumOnly: c.premiumOnly, sortOrder: c.sortOrder }),
    onSuccess: () => { toast.success('Category updated'); void qc.invalidateQueries({ queryKey: ['admin', 'categories'] }) },
    onError: (e) => toast.error('Could not update category', errorMessage(e)),
  })
  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <Card>
        <CardHeader><CardTitle>Practice categories</CardTitle><CardDescription>Enable scenarios or reserve them for Premium.</CardDescription></CardHeader>
        <CardContent>
          {cats.error ? <ErrorState error={cats.error} onRetry={() => cats.refetch()} /> : cats.isLoading ? <TableSkeleton /> : !cats.data?.length ? (
            <EmptyState icon={FileText} title="No categories" />
          ) : (
            <TableWrap>
              <thead><tr><Th>Category</Th><Th>Mode</Th><Th>Enabled</Th><Th>Premium only</Th></tr></thead>
              <tbody>
                {cats.data.map((c) => (
                  <tr key={c.id}>
                    <Td><p className="font-semibold">{c.name}</p>{c.description && <p className="text-xs text-muted-foreground">{c.description}</p>}</Td>
                    <Td className="text-muted-foreground">{modeLabels[c.mode]}</Td>
                    <Td><Switch checked={c.isEnabled} disabled={m.isPending} label={`Enable ${c.name}`} onCheckedChange={(v) => m.mutate({ ...c, isEnabled: v })} /></Td>
                    <Td><Switch checked={c.premiumOnly} disabled={m.isPending} label={`${c.name} premium only`} onCheckedChange={(v) => m.mutate({ ...c, premiumOnly: v })} /></Td>
                  </tr>
                ))}
              </tbody>
            </TableWrap>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>System settings</CardTitle><CardDescription>Platform-wide configuration values.</CardDescription></CardHeader>
        <CardContent>
          {settings.error ? <ErrorState error={settings.error} onRetry={() => settings.refetch()} /> : settings.isLoading ? <TableSkeleton /> : !settings.data?.length ? (
            <EmptyState icon={FileText} title="No settings" />
          ) : (
            <ul className="divide-y">{settings.data.map((s) => <SettingRow key={s.key} k={s.key} value={s.value} description={s.description} />)}</ul>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export function AdminPage() {
  const [tab, setTab] = useState<Tab>('overview')
  return (
    <>
      <PageHeader eyebrow="Administration" title="Platform administration" description="Users, sessions, AI usage and service health across VoxMentor." />
      <Tabs className="mb-6" value={tab} onChange={setTab} items={[
        { value: 'overview', label: 'Overview' },
        { value: 'users', label: 'Users' },
        { value: 'sessions', label: 'Sessions' },
        { value: 'ai', label: 'AI usage' },
        { value: 'health', label: 'Service health' },
        { value: 'orgs', label: 'Organisations' },
        { value: 'content', label: 'Content' },
      ]} />
      {tab === 'overview' && <OverviewTab />}
      {tab === 'users' && <UsersTab />}
      {tab === 'sessions' && <SessionsTab />}
      {tab === 'ai' && <AiTab />}
      {tab === 'health' && <HealthTab />}
      {tab === 'orgs' && <OrgsTab />}
      {tab === 'content' && <ContentTab />}
    </>
  )
}
