import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Download, KeyRound, ShieldCheck, Trash2, UserRound, SlidersHorizontal } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { z } from 'zod'
import { PageHeader } from '@/components/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, Dialog, ErrorState, PageLoader } from '@/components/ui/feedback'
import { Checkbox, Field, Input, Select, Switch } from '@/components/ui/input'
import { Tabs } from '@/components/ui/tabs'
import { toast } from '@/components/ui/toast'
import { passwordSchema } from '@/features/authentication/schemas'
import { applyServerErrors } from '@/hooks/useServerErrors'
import { qk, useMeta, useProfile } from '@/hooks/queries'
import { authApi, profileApi, sessionsApi } from '@/services/api'
import { errorMessage } from '@/services/http'
import { useAuthStore } from '@/stores/auth-store'
import type { CorrectionIntensity, Profile, ProficiencyLevel } from '@/types/api'
import { formatDate } from '@/utils/format'
import { correctionLabels, levelLabels } from '@/utils/labels'

type Tab = 'profile' | 'preferences' | 'security' | 'privacy'

export function SettingsPage() {
  const [params, setParams] = useSearchParams()
  const tab = (['profile', 'preferences', 'security', 'privacy'].includes(params.get('tab') ?? '') ? params.get('tab') : 'profile') as Tab
  const profile = useProfile()

  return (
    <>
      <PageHeader title="Settings" description="Your profile, learning preferences, security and privacy." />
      <Tabs className="mb-6" value={tab} onChange={(t) => setParams({ tab: t }, { replace: true })} items={[
        { value: 'profile', label: <><UserRound className="size-4" />Profile</> },
        { value: 'preferences', label: <><SlidersHorizontal className="size-4" />Preferences</> },
        { value: 'security', label: <><KeyRound className="size-4" />Security</> },
        { value: 'privacy', label: <><ShieldCheck className="size-4" />Privacy & data</> },
      ]} />
      {profile.isLoading ? <PageLoader /> : profile.error ? <ErrorState error={profile.error} onRetry={() => profile.refetch()} /> : (
        <div className="max-w-3xl">
          {tab === 'profile' && <ProfileForm profile={profile.data!} />}
          {tab === 'preferences' && <PreferencesForm profile={profile.data!} />}
          {tab === 'security' && <SecurityPanel profile={profile.data!} />}
          {tab === 'privacy' && <PrivacyPanel profile={profile.data!} />}
        </div>
      )}
    </>
  )
}

const profileSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter your name.').max(120),
  country: z.string().max(80).optional(),
  timeZone: z.string().max(80).optional(),
  headline: z.string().max(160).optional(),
})

function ProfileForm({ profile }: { profile: Profile }) {
  const qc = useQueryClient()
  const { user, setUser } = useAuthStore()
  const form = useForm<z.infer<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    defaultValues: { fullName: profile.fullName, country: profile.country ?? '', timeZone: profile.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone, headline: profile.headline ?? '' },
  })
  const onSubmit = form.handleSubmit(async (v) => {
    try {
      const updated = await profileApi.update({ fullName: v.fullName, country: v.country || null, timeZone: v.timeZone || null, headline: v.headline || null })
      qc.setQueryData(qk.profile, updated)
      if (user) setUser({ ...user, fullName: updated.fullName })
      form.reset(v)
      toast.success('Profile saved')
    } catch (err) {
      const msg = applyServerErrors(err, form.setError, ['fullName', 'country', 'timeZone', 'headline'])
      if (msg) toast.error('Could not save', msg)
    }
  })
  const { errors, isSubmitting, isDirty } = form.formState
  return (
    <Card>
      <form onSubmit={onSubmit} noValidate>
        <CardHeader><CardTitle>Profile</CardTitle><CardDescription>Member since {formatDate(profile.createdAtUtc)}</CardDescription></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" error={errors.fullName?.message}>{(p) => <Input {...p} {...form.register('fullName')} />}</Field>
          <Field label="Email" hint={profile.emailVerified ? 'Verified' : 'Not verified yet'}>{(p) => <Input {...p} value={profile.email} disabled readOnly />}</Field>
          <Field label="Country" optional>{(p) => <Input {...p} {...form.register('country')} placeholder="e.g. Nigeria" />}</Field>
          <Field label="Time zone" optional>{(p) => <Input {...p} {...form.register('timeZone')} />}</Field>
          <Field label="Headline" optional className="sm:col-span-2" hint="Used to personalise interview practice, e.g. “Final-year economics student”.">
            {(p) => <Input {...p} {...form.register('headline')} />}
          </Field>
        </CardContent>
        <CardFooter className="justify-end"><Button type="submit" loading={isSubmitting} disabled={!isDirty}>Save changes</Button></CardFooter>
      </form>
    </Card>
  )
}

function PreferencesForm({ profile }: { profile: Profile }) {
  const qc = useQueryClient()
  const { data: meta } = useMeta()
  const [prefs, setPrefs] = useState(profile.preferences)
  const save = useMutation({
    mutationFn: () => profileApi.preferences(prefs),
    onSuccess: (p) => { qc.setQueryData(qk.profile, p); toast.success('Preferences saved') },
    onError: (e) => toast.error('Could not save', errorMessage(e)),
  })
  return (
    <Card>
      <CardHeader><CardTitle>Learning preferences</CardTitle><CardDescription>Defaults for new sessions. You can override them per session.</CardDescription></CardHeader>
      <CardContent className="grid gap-4 sm:grid-cols-2">
        <Field label="Practice language">{(p) => (
          <Select {...p} value={prefs.targetLanguage} onChange={(e) => setPrefs({ ...prefs, targetLanguage: e.target.value })}>
            {(meta?.languages ?? []).map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}
          </Select>
        )}</Field>
        <Field label="Level">{(p) => (
          <Select {...p} value={prefs.proficiencyLevel} onChange={(e) => setPrefs({ ...prefs, proficiencyLevel: e.target.value as ProficiencyLevel })}>
            {(Object.keys(levelLabels) as ProficiencyLevel[]).map((l) => <option key={l} value={l}>{levelLabels[l]}</option>)}
          </Select>
        )}</Field>
        <Field label="Corrections">{(p) => (
          <Select {...p} value={prefs.correctionIntensity} onChange={(e) => setPrefs({ ...prefs, correctionIntensity: e.target.value as CorrectionIntensity })}>
            {(Object.keys(correctionLabels) as CorrectionIntensity[]).map((c) => <option key={c} value={c}>{correctionLabels[c].label}</option>)}
          </Select>
        )}</Field>
        <Field label="Default session length (minutes)">{(p) => (
          <Input {...p} type="number" min={3} max={60} value={prefs.preferredSessionMinutes} onChange={(e) => setPrefs({ ...prefs, preferredSessionMinutes: Number(e.target.value) })} />
        )}</Field>
        <Field label="Goals" optional className="sm:col-span-2" hint="Comma-separated">{(p) => (
          <Input {...p} value={prefs.objectives.join(', ')} onChange={(e) => setPrefs({ ...prefs, objectives: e.target.value.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 10) })} />
        )}</Field>
        <Field label="Areas you find difficult" optional className="sm:col-span-2" hint="Comma-separated. Your tutor will pay extra attention to these.">{(p) => (
          <Input {...p} value={prefs.difficultyAreas.join(', ')} onChange={(e) => setPrefs({ ...prefs, difficultyAreas: e.target.value.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 10) })} />
        )}</Field>
      </CardContent>
      <CardFooter className="justify-end"><Button loading={save.isPending} onClick={() => save.mutate()}>Save preferences</Button></CardFooter>
    </Card>
  )
}

const pwSchema = z.object({ currentPassword: z.string().min(1, 'Enter your current password.'), newPassword: passwordSchema, confirm: z.string() })
  .refine((v) => v.newPassword === v.confirm, { path: ['confirm'], message: 'Passwords do not match.' })

function SecurityPanel({ profile }: { profile: Profile }) {
  const form = useForm<z.infer<typeof pwSchema>>({ resolver: zodResolver(pwSchema) })
  const onSubmit = form.handleSubmit(async (v) => {
    try {
      await authApi.changePassword({ currentPassword: v.currentPassword, newPassword: v.newPassword })
      form.reset({ currentPassword: '', newPassword: '', confirm: '' })
      toast.success('Password changed', 'Other devices have been signed out.')
    } catch (err) {
      const msg = applyServerErrors(err, form.setError, ['currentPassword', 'newPassword'])
      if (msg) toast.error('Could not change password', msg)
    }
  })
  const resend = useMutation({ mutationFn: authApi.resendVerification, onSuccess: () => toast.success('Verification email sent'), onError: (e) => toast.error('Could not send', errorMessage(e)) })
  const { errors, isSubmitting } = form.formState
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <div><CardTitle>Email verification</CardTitle><CardDescription>{profile.email}</CardDescription></div>
          {profile.emailVerified ? <Badge variant="success">Verified</Badge> : <Button size="sm" variant="outline" loading={resend.isPending} onClick={() => resend.mutate()}>Resend email</Button>}
        </CardHeader>
      </Card>
      <Card>
        <form onSubmit={onSubmit} noValidate>
          <CardHeader><CardTitle>Change password</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <Field label="Current password" error={errors.currentPassword?.message}>{(p) => <Input {...p} type="password" autoComplete="current-password" {...form.register('currentPassword')} />}</Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="New password" error={errors.newPassword?.message}>{(p) => <Input {...p} type="password" autoComplete="new-password" {...form.register('newPassword')} />}</Field>
              <Field label="Confirm new password" error={errors.confirm?.message}>{(p) => <Input {...p} type="password" autoComplete="new-password" {...form.register('confirm')} />}</Field>
            </div>
          </CardContent>
          <CardFooter className="justify-end"><Button type="submit" loading={isSubmitting}>Update password</Button></CardFooter>
        </form>
      </Card>
    </div>
  )
}

function PrivacyPanel({ profile }: { profile: Profile }) {
  const qc = useQueryClient()
  const navigate = useNavigate()
  const { user, setUser, clear } = useAuthStore()
  const [dialog, setDialog] = useState<'data' | 'account' | null>(null)
  const [password, setPassword] = useState('')
  const [understood, setUnderstood] = useState(false)
  const [exporting, setExporting] = useState(false)

  const consent = useMutation({
    mutationFn: (v: boolean) => profileApi.consent(v),
    onSuccess: (p) => { qc.setQueryData(qk.profile, p); if (user) setUser({ ...user, transcriptConsent: !!p.transcriptConsentAtUtc }); toast.success(p.transcriptConsentAtUtc ? 'Consent given' : 'Consent withdrawn') },
    onError: (e) => toast.error('Could not update consent', errorMessage(e)),
  })
  const del = useMutation({
    mutationFn: (deleteAccount: boolean) => profileApi.deleteData({ deleteAccount, password: deleteAccount ? password : undefined }),
    onSuccess: async (_, deleteAccount) => {
      setDialog(null); setPassword(''); setUnderstood(false)
      if (deleteAccount) { clear(); navigate('/', { replace: true }); return }
      await qc.invalidateQueries()
      toast.success('Your learning data has been deleted')
    },
    onError: (e) => toast.error('Deletion failed', errorMessage(e)),
  })

  /** Exports your sessions and transcripts as JSON, fetched from the API (nothing is generated client-side). */
  const exportData = async () => {
    setExporting(true)
    try {
      const all = []
      let page = 1
      for (;;) {
        const res = await sessionsApi.list({ page, pageSize: 50 })
        all.push(...res.items)
        if (page >= res.totalPages) break
        page++
      }
      const sessions = await Promise.all(all.map(async (s) => ({ ...s, transcript: await sessionsApi.transcripts(s.id).catch(() => []) })))
      const blob = new Blob([JSON.stringify({ exportedAtUtc: new Date().toISOString(), profile, sessions }, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url; a.download = 'voxmentor-data.json'; a.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      toast.error('Export failed', errorMessage(err))
    } finally { setExporting(false) }
  }

  const hasConsent = !!profile.transcriptConsentAtUtc
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex-row items-start justify-between gap-4">
          <div className="space-y-1">
            <CardTitle>Transcript consent</CardTitle>
            <CardDescription>
              {hasConsent ? `Given on ${formatDate(profile.transcriptConsentAtUtc)}.` : 'Not given.'} Required to start voice sessions — transcripts are needed to respond to you and generate feedback. Audio is not recorded.
            </CardDescription>
          </div>
          <Switch checked={hasConsent} disabled={consent.isPending} onCheckedChange={(v) => consent.mutate(v)} label="Transcript consent" />
        </CardHeader>
      </Card>

      <Card>
        <CardHeader><CardTitle>Export your data</CardTitle><CardDescription>Download your sessions and transcripts as a JSON file.</CardDescription></CardHeader>
        <CardFooter><Button variant="outline" loading={exporting} onClick={exportData}><Download />Export</Button></CardFooter>
      </Card>

      <Card className="border-danger/30">
        <CardHeader><CardTitle className="text-danger">Delete data</CardTitle><CardDescription>Permanent actions. These cannot be undone.</CardDescription></CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between">
            <div><p className="font-semibold">Delete learning data</p><p className="text-sm text-muted-foreground">All sessions, transcripts, reports, goals and progress. Your account stays.</p></div>
            <Button variant="danger-outline" onClick={() => setDialog('data')}><Trash2 />Delete data</Button>
          </div>
          <div className="flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between">
            <div><p className="font-semibold">Delete account</p><p className="text-sm text-muted-foreground">Deletes your learning data and anonymises your account. You'll be signed out.</p></div>
            <Button variant="danger" onClick={() => setDialog('account')}><Trash2 />Delete account</Button>
          </div>
        </CardContent>
      </Card>

      <Dialog open={dialog !== null} onClose={() => { setDialog(null); setPassword(''); setUnderstood(false) }}
        title={dialog === 'account' ? 'Delete your account?' : 'Delete all learning data?'}
        description={dialog === 'account' ? 'Your learning data will be deleted and your account anonymised. This cannot be undone.' : 'Every session, transcript and report will be permanently deleted.'}
        footer={<>
          <Button variant="outline" onClick={() => setDialog(null)}>Cancel</Button>
          <Button variant="danger" loading={del.isPending} disabled={!understood || (dialog === 'account' && !password)} onClick={() => del.mutate(dialog === 'account')}>Delete permanently</Button>
        </>}>
        <div className="space-y-4">
          {dialog === 'account' && <Field label="Confirm with your password">{(p) => <Input {...p} type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />}</Field>}
          <Checkbox checked={understood} onChange={(e) => setUnderstood(e.target.checked)} label="I understand this is permanent." />
          {dialog === 'account' && <Alert variant="info">If you have a paid plan, cancel it first from Plan & billing.</Alert>}
        </div>
      </Dialog>
    </div>
  )
}
