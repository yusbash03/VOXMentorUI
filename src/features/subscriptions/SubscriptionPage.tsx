import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Check, CreditCard, FlaskConical, Receipt, Sparkles } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/components/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, Dialog, ErrorState, Progress, Skeleton } from '@/components/ui/feedback'
import { toast } from '@/components/ui/toast'
import { qk, usePlans, useSubscription } from '@/hooks/queries'
import { authApi, billingApi } from '@/services/api'
import { errorMessage } from '@/services/http'
import { useAuthStore } from '@/stores/auth-store'
import type { CheckoutResponse, Plan } from '@/types/api'
import { cn } from '@/utils/cn'
import { formatDate, formatMinutes, formatMoney } from '@/utils/format'
import { modeLabels } from '@/utils/labels'

export function SubscriptionPage() {
  const qc = useQueryClient()
  const [params, setParams] = useSearchParams()
  const setUser = useAuthStore((s) => s.setUser)
  const sub = useSubscription()
  const plans = usePlans()
  const billing = useQuery({ queryKey: qk.billing, queryFn: billingApi.history })
  const [checkout, setCheckout] = useState<CheckoutResponse | null>(null)
  const [confirmCancel, setConfirmCancel] = useState(false)

  const refreshAll = async () => {
    await Promise.all([
      qc.invalidateQueries({ queryKey: qk.subscription }),
      qc.invalidateQueries({ queryKey: qk.billing }),
      qc.invalidateQueries({ queryKey: qk.dashboard }),
    ])
    // Plan tier is embedded in the user object shown in the sidebar.
    authApi.me().then(setUser).catch(() => {})
  }

  const trial = useMutation({
    mutationFn: () => billingApi.startTrial('premium'),
    onSuccess: async () => { toast.success('Your Premium trial has started'); await refreshAll() },
    onError: (e) => toast.error('Could not start trial', errorMessage(e)),
  })
  const startCheckout = useMutation({
    mutationFn: (code: string) => billingApi.checkout(code),
    onSuccess: (res) => {
      if (res.provider === 'sandbox' || !res.redirectUrl) setCheckout(res)
      else window.location.assign(res.redirectUrl)
    },
    onError: (e) => toast.error('Could not start checkout', errorMessage(e)),
  })
  const confirm = useMutation({
    mutationFn: (ref: string) => billingApi.confirm(ref),
    onSuccess: async () => { setCheckout(null); setParams({}, { replace: true }); toast.success('Plan activated (sandbox)'); await refreshAll() },
    onError: (e) => toast.error('Could not confirm', errorMessage(e)),
  })
  const cancel = useMutation({
    mutationFn: billingApi.cancel,
    onSuccess: async () => { setConfirmCancel(false); toast.success('Your plan will not renew'); await refreshAll() },
    onError: (e) => toast.error('Could not cancel', errorMessage(e)),
  })

  // Returning from a provider redirect (sandbox uses the same URL shape).
  const sandboxRef = params.get('sandbox_ref')
  useEffect(() => {
    if (sandboxRef && !checkout) setCheckout({ provider: 'sandbox', redirectUrl: null, reference: sandboxRef, requiresConfirmation: true, message: 'Sandbox mode: no real payment will be taken.' })
  }, [sandboxRef, checkout])

  if (sub.error) return <ErrorState error={sub.error} onRetry={() => sub.refetch()} />
  const s = sub.data
  const current = s?.plan
  const trialAvailable = !!current && current.tier === 'Free' && (plans.data?.some((p) => p.code === 'premium' && p.trialDays > 0) ?? false)

  return (
    <>
      <PageHeader title="Plan & billing" description="Manage your plan and see your usage this week." />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardDescription>Current plan</CardDescription>
            {s ? (
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle className="text-2xl">{current!.name}</CardTitle>
                <Badge variant={s.status === 'Trialing' ? 'warning' : 'success'}>{s.status === 'Trialing' ? 'Trial' : s.status}</Badge>
                {s.source === 'organization' && <Badge variant="outline">Provided by your institution</Badge>}
                {s.cancelAtPeriodEnd && <Badge variant="muted">Ends {formatDate(s.currentPeriodEndUtc)}</Badge>}
              </div>
            ) : <Skeleton className="h-8 w-40" />}
          </CardHeader>
          <CardContent className="space-y-5">
            {s ? (
              <>
                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <p className="text-xs text-muted-foreground">Sessions this week</p>
                    <p className="font-display text-xl font-bold">{s.sessionsUsedThisWeek}{s.weeklySessionLimit !== null && <span className="text-sm font-normal text-muted-foreground"> / {s.weeklySessionLimit}</span>}</p>
                    {s.weeklySessionLimit !== null && <Progress className="mt-2" value={s.sessionsUsedThisWeek} max={s.weeklySessionLimit} label="Weekly sessions" />}
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Practice this week</p>
                    <p className="font-display text-xl font-bold">{formatMinutes(Math.round(s.practiceSecondsThisWeek / 60))}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">{s.trialEndsAtUtc ? 'Trial ends' : s.currentPeriodEndUtc ? (s.cancelAtPeriodEnd ? 'Access until' : 'Renews') : 'Allowance resets'}</p>
                    <p className="font-display text-xl font-bold">{formatDate(s.trialEndsAtUtc ?? s.currentPeriodEndUtc ?? s.weekResetsAtUtc)}</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {current!.allowedModes.map((m) => <Badge key={m} variant="default">{modeLabels[m]}</Badge>)}
                  <Badge variant="muted">Up to {current!.maxSessionMinutes} min/session</Badge>
                  {current!.advancedAssessments && <Badge variant="muted">Detailed reports</Badge>}
                  {current!.liveFeedback && <Badge variant="muted">Live corrections</Badge>}
                </div>
                {current!.tier !== 'Free' && s.source !== 'organization' && !s.cancelAtPeriodEnd && (
                  <Button variant="danger-outline" size="sm" onClick={() => setConfirmCancel(true)}>Cancel plan</Button>
                )}
              </>
            ) : <Skeleton className="h-24" />}
          </CardContent>
        </Card>

        <Card className="bg-navy-gradient border-0 text-white">
          <CardHeader>
            <Sparkles className="size-5 text-violet-200" />
            <CardTitle className="text-white">Go further with Premium</CardTitle>
            <CardDescription className="text-white/70">IELTS simulations, technical interviews, longer sessions and detailed reports.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {trialAvailable && <Button variant="white" className="w-full" loading={trial.isPending} onClick={() => trial.mutate()}>Start free 7-day trial</Button>}
            {current?.tier === 'Free' && (
              <Button variant="outline" className="w-full border-white/25 bg-transparent text-white hover:bg-white/10" loading={startCheckout.isPending} onClick={() => startCheckout.mutate('premium')}>
                <CreditCard />Upgrade now
              </Button>
            )}
            {current && current.tier !== 'Free' && <p className="text-sm text-white/80">You're on {current.name}. Enjoy!</p>}
          </CardContent>
        </Card>
      </div>

      <h2 className="mb-4 mt-10 text-lg font-bold">Compare plans</h2>
      {plans.isLoading ? <div className="grid gap-4 md:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-80 rounded-xl" />)}</div>
        : plans.error ? <ErrorState error={plans.error} onRetry={() => plans.refetch()} /> : (
          <div className="grid gap-4 md:grid-cols-3">
            {plans.data!.map((p) => <PlanCard key={p.code} plan={p} current={current?.code === p.code}
              onChoose={p.code === 'premium' && current?.tier === 'Free' ? () => startCheckout.mutate(p.code) : undefined} busy={startCheckout.isPending} />)}
          </div>
        )}

      <Card className="mt-10">
        <CardHeader><CardTitle className="flex items-center gap-2"><Receipt className="size-4" />Billing history</CardTitle></CardHeader>
        <CardContent>
          {billing.isLoading ? <Skeleton className="h-20" /> : !billing.data?.length ? <p className="text-sm text-muted-foreground">No billing records yet.</p> : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <tr><th scope="col" className="py-2">Date</th><th scope="col" className="py-2">Description</th><th scope="col" className="py-2">Status</th><th scope="col" className="py-2 text-right">Amount</th></tr>
                </thead>
                <tbody>
                  {billing.data.map((b) => (
                    <tr key={b.id} className="border-t">
                      <td className="py-2.5">{formatDate(b.createdAtUtc)}</td>
                      <td className="py-2.5">{b.description}</td>
                      <td className="py-2.5">
                        <Badge variant={b.status === 'Succeeded' ? 'success' : b.status === 'Sandbox' ? 'warning' : b.status === 'Failed' ? 'danger' : 'muted'}>
                          {b.status === 'Sandbox' ? 'Sandbox — not charged' : b.status}
                        </Badge>
                      </td>
                      <td className="py-2.5 text-right tabular-nums">{formatMoney(b.amountMinor, b.currency)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!checkout} onClose={() => { setCheckout(null); setParams({}, { replace: true }) }} title="Sandbox checkout"
        description="Payments are running in sandbox mode. No card is charged and no real payment is recorded."
        footer={<>
          <Button variant="outline" onClick={() => { setCheckout(null); setParams({}, { replace: true }) }}>Cancel</Button>
          <Button loading={confirm.isPending} onClick={() => checkout && confirm.mutate(checkout.reference)}><FlaskConical />Activate test plan</Button>
        </>}>
        <Alert variant="warning">{checkout?.message}</Alert>
        <p className="mt-3 break-all font-mono text-xs text-muted-foreground">Reference: {checkout?.reference}</p>
      </Dialog>

      <Dialog open={confirmCancel} onClose={() => setConfirmCancel(false)} title="Cancel your plan?" size="sm"
        description="You'll keep access until the end of the current period, then move to the Free plan."
        footer={<><Button variant="outline" onClick={() => setConfirmCancel(false)}>Keep plan</Button><Button variant="danger" loading={cancel.isPending} onClick={() => cancel.mutate()}>Cancel plan</Button></>} />
    </>
  )
}

function PlanCard({ plan, current, onChoose, busy }: { plan: Plan; current: boolean; onChoose?: () => void; busy: boolean }) {
  const featured = plan.code === 'premium'
  return (
    <Card className={cn('flex flex-col p-6', featured && 'ring-2 ring-primary', current && 'bg-accent/30')}>
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-bold">{plan.name}</h3>
        {current ? <Badge variant="success">Current</Badge> : featured ? <Badge variant="primary">Most popular</Badge> : null}
      </div>
      <p className="mt-3">
        {plan.tier === 'Institutional' && plan.priceMonthlyMinor === 0
          ? <span className="font-display text-3xl font-bold">Custom</span>
          : <><span className="font-display text-3xl font-bold">{formatMoney(plan.priceMonthlyMinor, plan.currency)}</span><span className="text-sm text-muted-foreground"> / month</span></>}
      </p>
      <ul className="mt-5 flex-1 space-y-2 text-sm">
        {plan.features.map((f) => <li key={f} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-success" />{f}</li>)}
      </ul>
      {onChoose && <Button className="mt-6 w-full" loading={busy} onClick={onChoose}>Choose {plan.name}</Button>}
      {plan.tier === 'Institutional' && !current && <p className="mt-6 text-center text-xs text-muted-foreground">For schools and organisations — contact us to set up seats.</p>}
    </Card>
  )
}
