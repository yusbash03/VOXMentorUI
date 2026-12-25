import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Mic, Radio, ShieldCheck, Video } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/components/PageHeader'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, Dialog, PageLoader } from '@/components/ui/feedback'
import { Field, Select, Switch } from '@/components/ui/input'
import { IeltsSection } from '@/features/ielts/IeltsSection'
import { InterviewSection } from '@/features/interviews/InterviewSection'
import { LanguageSection } from '@/features/language-learning/LanguageSection'
import { qk, useMeta, useProfile, useSubscription } from '@/hooks/queries'
import { profileApi, sessionsApi } from '@/services/api'
import { ApiError, errorMessage } from '@/services/http'
import { useAuthStore } from '@/stores/auth-store'
import { useLiveSessionStore } from '@/stores/live-session-store'
import type { AiPersonality, CorrectionIntensity, LanguageScenario, PracticeMode, ProficiencyLevel } from '@/types/api'
import { correctionLabels, levelLabels, modeLabels, personalityLabels } from '@/utils/labels'
import { schemaFor, toRequest, type ConfigValues } from './config-schema'

const modeByPath: Record<string, PracticeMode> = { language: 'Language', ielts: 'Ielts', interview: 'Interview' }
const scenarios = ['Casual', 'Business', 'Travel', 'Academic', 'PublicSpeaking', 'Vocabulary', 'Grammar', 'Pronunciation']

type StartProblem = { kind: 'consent' } | { kind: 'entitlement'; message: string } | { kind: 'in_progress'; message: string } | { kind: 'error'; message: string }

export function PracticeConfigPage() {
  const { mode: modePath = '' } = useParams()
  const mode = modeByPath[modePath]
  if (!mode) return <Navigate to="/practice" replace />
  return <ConfigForm key={mode} mode={mode} />
}

function ConfigForm({ mode }: { mode: PracticeMode }) {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { user, setUser } = useAuthStore()
  const putJoin = useLiveSessionStore((s) => s.put)
  const meta = useMeta()
  const profile = useProfile()
  const sub = useSubscription()
  const [problem, setProblem] = useState<StartProblem | null>(null)
  const [consenting, setConsenting] = useState(false)

  if (meta.isLoading || profile.isLoading || sub.isLoading) return <PageLoader label="Preparing your session options…" />
  const prefs = profile.data?.preferences
  const maxMinutes = sub.data?.plan.maxSessionMinutes ?? 10
  const initialScenario = params.get('scenario')

  return (
    <Inner
      mode={mode}
      defaults={{
        scenario: (initialScenario && scenarios.includes(initialScenario) ? initialScenario : 'Casual') as LanguageScenario,
        language: mode === 'Ielts' ? (prefs?.targetLanguage?.startsWith('en') ? prefs.targetLanguage : 'en-GB') : prefs?.targetLanguage ?? 'en-US',
        level: (prefs?.proficiencyLevel ?? 'B1') as ProficiencyLevel,
        topic: '',
        personality: (mode === 'Language' ? 'Friendly' : 'Professional') as AiPersonality,
        correctionIntensity: (prefs?.correctionIntensity ?? 'Balanced') as CorrectionIntensity,
        durationMinutes: Math.min(mode === 'Ielts' ? 14 : prefs?.preferredSessionMinutes ?? 10, maxMinutes),
        videoEnabled: false,
        interviewType: 'Behavioral',
        jobTitle: '',
        industry: '',
        experienceLevel: 'Entry',
        difficulty: 'Medium',
        skills: '',
        jobDescription: '',
      }}
      maxMinutes={maxMinutes}
      technicalAllowed={sub.data?.plan.allowTechnicalInterviews ?? false}
      modeAllowed={sub.data?.plan.allowedModes.includes(mode) ?? true}
      realtimeAvailable={meta.data?.realtimeAvailable ?? false}
      languages={meta.data?.languages ?? []}
      problem={problem}
      setProblem={setProblem}
      consenting={consenting}
      onConsent={async (retry) => {
        setConsenting(true)
        try {
          await profileApi.consent(true)
          if (user) setUser({ ...user, transcriptConsent: true })
          setProblem(null)
          await retry()
        } catch (err) {
          setProblem({ kind: 'error', message: errorMessage(err) })
        } finally { setConsenting(false) }
      }}
      onStart={async (values) => {
        setProblem(null)
        try {
          const join = await sessionsApi.create(toRequest(mode, values))
          putJoin(join)
          void queryClient.invalidateQueries({ queryKey: qk.dashboard })
          navigate(`/session/${join.session.id}`)
        } catch (err) {
          if (err instanceof ApiError) {
            if (err.code === 'consent_required') return setProblem({ kind: 'consent' })
            if (err.status === 402) return setProblem({ kind: 'entitlement', message: err.message })
            if (err.code === 'session_in_progress') return setProblem({ kind: 'in_progress', message: err.message })
          }
          setProblem({ kind: 'error', message: errorMessage(err) })
        }
      }}
    />
  )
}

function Inner({ mode, defaults, maxMinutes, technicalAllowed, modeAllowed, realtimeAvailable, languages, problem, setProblem, consenting, onConsent, onStart }: {
  mode: PracticeMode
  defaults: ConfigValues
  maxMinutes: number
  technicalAllowed: boolean
  modeAllowed: boolean
  realtimeAvailable: boolean
  languages: { code: string; name: string }[]
  problem: StartProblem | null
  setProblem: (p: StartProblem | null) => void
  consenting: boolean
  onConsent: (retry: () => Promise<void>) => Promise<void>
  onStart: (v: ConfigValues) => Promise<void>
}) {
  const schema = useMemo(() => schemaFor(mode), [mode])
  const form = useForm<ConfigValues>({ resolver: zodResolver(schema), defaultValues: defaults })
  const submit = form.handleSubmit(onStart)
  const { isSubmitting, errors } = form.formState
  const duration = form.watch('durationMinutes')
  const video = form.watch('videoEnabled')
  const languageOptions = mode === 'Ielts' ? languages.filter((l) => l.code.startsWith('en')) : languages
  const durations = [5, 10, 15, 20, 30].filter((d) => d <= maxMinutes)
  if (!durations.includes(maxMinutes)) durations.push(maxMinutes)

  return (
    <form onSubmit={submit} noValidate>
      <Link to="/practice" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" />All modes</Link>
      <PageHeader eyebrow={modeLabels[mode]} title="Configure your session" description="Pick your options, then join the room. Your AI partner joins automatically." />

      {!modeAllowed && (
        <Alert variant="warning" className="mb-6" title="This mode is part of Premium" action={<Link to="/subscription" className={buttonVariants({ size: 'sm' })}>See plans</Link>}>
          Upgrade or start a free trial to practise {modeLabels[mode]}.
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          {mode === 'Language' && <LanguageSection form={form} />}
          {mode === 'Ielts' && <IeltsSection />}
          {mode === 'Interview' && <InterviewSection form={form} technicalAllowed={technicalAllowed} />}
        </div>

        <div className="space-y-6 lg:sticky lg:top-24 lg:self-start">
          <Card>
            <CardHeader><CardTitle>Session options</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <Field label="Language" error={errors.language?.message}>
                {(p) => (
                  <Select {...p} {...form.register('language')}>
                    {languageOptions.map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}
                  </Select>
                )}
              </Field>
              <Field label={mode === 'Interview' ? 'Your language level' : 'Level'}>
                {(p) => (
                  <Select {...p} {...form.register('level')}>
                    {(Object.keys(levelLabels) as ProficiencyLevel[]).map((l) => <option key={l} value={l}>{levelLabels[l]}</option>)}
                  </Select>
                )}
              </Field>
              {mode !== 'Ielts' && (
                <Field label="Tutor personality">
                  {(p) => (
                    <Select {...p} {...form.register('personality')}>
                      {(Object.keys(personalityLabels) as AiPersonality[]).map((l) => <option key={l} value={l}>{personalityLabels[l]}</option>)}
                    </Select>
                  )}
                </Field>
              )}
              {mode === 'Language' && (
                <Field label="Corrections" hint={correctionLabels[form.watch('correctionIntensity')].description}>
                  {(p) => (
                    <Select {...p} {...form.register('correctionIntensity')}>
                      {(Object.keys(correctionLabels) as CorrectionIntensity[]).map((l) => <option key={l} value={l}>{correctionLabels[l].label}</option>)}
                    </Select>
                  )}
                </Field>
              )}
              <fieldset>
                <legend className="mb-1.5 text-sm font-medium">Duration</legend>
                <div className="flex flex-wrap gap-2">
                  {durations.sort((a, b) => a - b).map((d) => (
                    <button key={d} type="button" onClick={() => form.setValue('durationMinutes', d)} aria-pressed={duration === d}
                      className={`cursor-pointer rounded-full border px-3 py-1 text-sm font-medium transition-colors ${duration === d ? 'border-primary bg-primary text-primary-foreground' : 'hover:bg-muted'}`}>
                      {d} min
                    </button>
                  ))}
                </div>
                <p className="mt-1.5 text-xs text-muted-foreground">Your plan allows up to {maxMinutes} minutes per session.</p>
              </fieldset>
              <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
                <div className="flex items-center gap-2.5 text-sm">
                  <Video className="size-4 text-muted-foreground" />
                  <div><p className="font-medium">Show my camera</p><p className="text-xs text-muted-foreground">Only shown to you. Not analysed or recorded.</p></div>
                </div>
                <Switch checked={video} onCheckedChange={(v) => form.setValue('videoEnabled', v)} label="Show my camera" />
              </div>
            </CardContent>
          </Card>

          {problem?.kind === 'entitlement' && (
            <Alert variant="warning" title="Plan limit reached" action={<Link to="/subscription" className={buttonVariants({ size: 'sm' })}>Upgrade</Link>}>{problem.message}</Alert>
          )}
          {problem?.kind === 'in_progress' && (
            <Alert variant="warning" title="Session already running" action={<Link to="/dashboard" className={buttonVariants({ size: 'sm', variant: 'outline' })}><Radio />Open</Link>}>{problem.message}</Alert>
          )}
          {problem?.kind === 'error' && <Alert variant="danger" title="Could not start the session">{problem.message}</Alert>}
          {!realtimeAvailable && <Alert variant="warning">Voice sessions are not configured on this server.</Alert>}

          <Button type="submit" size="lg" className="w-full" loading={isSubmitting} disabled={!modeAllowed || !realtimeAvailable}>
            <Mic />{isSubmitting ? 'Starting your AI partner…' : 'Start conversation'}
          </Button>
          <p className="text-center text-xs text-muted-foreground">Your browser will ask for microphone access.</p>
        </div>
      </div>

      <Dialog open={problem?.kind === 'consent'} onClose={() => setProblem(null)} title="Allow transcription?"
        description="We need your permission to transcribe this conversation so your tutor can respond and we can give you feedback."
        footer={<>
          <Button variant="outline" onClick={() => setProblem(null)}>Not now</Button>
          <Button loading={consenting} onClick={() => onConsent(() => submit())}><ShieldCheck />I consent — start</Button>
        </>}>
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
          <li>Transcripts are stored to generate your report and progress.</li>
          <li>Audio is not recorded or stored by VoxMentor.</li>
          <li>You can delete your data at any time in Settings.</li>
        </ul>
      </Dialog>
    </form>
  )
}
