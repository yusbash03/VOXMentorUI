import { ArrowLeft, ArrowRight, BookOpenCheck, BriefcaseBusiness, Building2, Check, GraduationCap, Lock, MessagesSquare, Plane, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Logo } from '@/components/brand/Logo'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Alert, Progress } from '@/components/ui/feedback'
import { Checkbox, Field, Select } from '@/components/ui/input'
import { useMeta } from '@/hooks/queries'
import { profileApi } from '@/services/api'
import { errorMessage } from '@/services/http'
import { useAuthStore } from '@/stores/auth-store'
import type { CorrectionIntensity, ProficiencyLevel } from '@/types/api'
import { cn } from '@/utils/cn'
import { correctionLabels, levelLabels } from '@/utils/labels'

const objectives = [
  { key: 'Everyday conversation', icon: MessagesSquare },
  { key: 'IELTS preparation', icon: BookOpenCheck },
  { key: 'Job interviews', icon: BriefcaseBusiness },
  { key: 'Business communication', icon: Building2 },
  { key: 'Travel', icon: Plane },
  { key: 'Academic study', icon: GraduationCap },
]
const difficulty = ['Grammar', 'Vocabulary', 'Fluency', 'Confidence speaking', 'Listening', 'Structuring answers', 'Past tense', 'Filler words']
const levelHints: Record<ProficiencyLevel, string> = {
  A1: 'I know basic words and phrases.',
  A2: 'I can handle simple, routine conversations.',
  B1: 'I can talk about familiar topics with some mistakes.',
  B2: 'I can discuss most topics fairly fluently.',
  C1: 'I speak fluently and flexibly in most situations.',
  C2: 'I speak with near-native precision.',
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active}
      className={cn('inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors',
        active ? 'border-primary bg-primary/10 text-primary' : 'hover:bg-muted')}>
      {active && <Check className="size-3.5" />}{children}
    </button>
  )
}

export function OnboardingPage() {
  const navigate = useNavigate()
  const { user, setUser } = useAuthStore()
  const { data: meta } = useMeta()
  const [step, setStep] = useState(0)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState({
    objectives: [] as string[],
    targetLanguage: 'en-US',
    nativeLanguage: '',
    proficiencyLevel: 'B1' as ProficiencyLevel,
    preferredSessionMinutes: 10,
    correctionIntensity: 'Balanced' as CorrectionIntensity,
    difficultyAreas: [] as string[],
    transcriptConsent: false,
  })
  const toggle = (key: 'objectives' | 'difficultyAreas', value: string) =>
    setForm((f) => ({ ...f, [key]: f[key].includes(value) ? f[key].filter((v) => v !== value) : [...f[key], value] }))

  const steps = ['Your goals', 'Language & level', 'Preferences', 'Privacy']

  const finish = async () => {
    setSaving(true); setError(null)
    try {
      await profileApi.onboarding({ ...form, nativeLanguage: form.nativeLanguage || null })
      if (user) setUser({ ...user, onboardingCompleted: true, transcriptConsent: form.transcriptConsent })
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setError(errorMessage(err))
    } finally { setSaving(false) }
  }

  return (
    <div className="bg-hero min-h-dvh">
      <div className="mx-auto flex max-w-2xl flex-col px-4 py-8 sm:py-12">
        <div className="mb-8 flex items-center justify-between">
          <Logo />
          <span className="text-sm text-muted-foreground">Step {step + 1} of {steps.length}</span>
        </div>
        <Progress value={step + 1} max={steps.length} className="mb-8 h-1.5" label="Onboarding progress" />

        <Card className="p-6 sm:p-8">
          {step === 0 && (
            <section className="space-y-6">
              <div className="space-y-1">
                <h1 className="text-2xl font-bold">What would you like to practise{user ? `, ${user.fullName.split(' ')[0]}` : ''}?</h1>
                <p className="text-sm text-muted-foreground">Pick everything that applies. We'll tailor your recommendations.</p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {objectives.map(({ key, icon: Icon }) => {
                  const active = form.objectives.includes(key)
                  return (
                    <button key={key} type="button" onClick={() => toggle('objectives', key)} aria-pressed={active}
                      className={cn('flex cursor-pointer items-center gap-3 rounded-xl border p-4 text-left text-sm font-medium transition-all',
                        active ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'hover:border-primary/40 hover:bg-muted/50')}>
                      <span className={cn('flex size-9 items-center justify-center rounded-lg', active ? 'bg-primary text-white' : 'bg-muted text-muted-foreground')}><Icon className="size-4.5" /></span>
                      {key}
                    </button>
                  )
                })}
              </div>
            </section>
          )}

          {step === 1 && (
            <section className="space-y-6">
              <div className="space-y-1">
                <h1 className="text-2xl font-bold">Language and level</h1>
                <p className="text-sm text-muted-foreground">Your tutor adapts vocabulary, speed and corrections to your level.</p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="I want to practise">
                  {(p) => (
                    <Select {...p} value={form.targetLanguage} onChange={(e) => setForm({ ...form, targetLanguage: e.target.value })}>
                      {(meta?.languages ?? [{ code: 'en-US', name: 'English (US)' }]).map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}
                    </Select>
                  )}
                </Field>
                <Field label="My first language" optional>
                  {(p) => (
                    <Select {...p} value={form.nativeLanguage} onChange={(e) => setForm({ ...form, nativeLanguage: e.target.value })}>
                      <option value="">Prefer not to say</option>
                      {(meta?.languages ?? []).map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}
                      <option value="other">Other</option>
                    </Select>
                  )}
                </Field>
              </div>
              <fieldset className="space-y-2">
                <legend className="mb-2 text-sm font-medium">My current level</legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {(Object.keys(levelLabels) as ProficiencyLevel[]).map((lvl) => (
                    <label key={lvl} className={cn('flex cursor-pointer gap-3 rounded-lg border p-3 text-sm transition-colors',
                      form.proficiencyLevel === lvl ? 'border-primary bg-primary/5' : 'hover:bg-muted/50')}>
                      <input type="radio" name="level" className="mt-0.5 accent-[var(--primary)]" checked={form.proficiencyLevel === lvl} onChange={() => setForm({ ...form, proficiencyLevel: lvl })} />
                      <span><span className="block font-semibold">{levelLabels[lvl]}</span><span className="text-muted-foreground">{levelHints[lvl]}</span></span>
                    </label>
                  ))}
                </div>
              </fieldset>
            </section>
          )}

          {step === 2 && (
            <section className="space-y-6">
              <div className="space-y-1">
                <h1 className="text-2xl font-bold">How should your tutor coach you?</h1>
                <p className="text-sm text-muted-foreground">You can change these any time, or per session.</p>
              </div>
              <fieldset>
                <legend className="mb-2 text-sm font-medium">Preferred session length</legend>
                <div className="flex flex-wrap gap-2">
                  {[5, 10, 15, 20, 30].map((m) => <Chip key={m} active={form.preferredSessionMinutes === m} onClick={() => setForm({ ...form, preferredSessionMinutes: m })}>{m} min</Chip>)}
                </div>
                <p className="mt-2 text-xs text-muted-foreground">Free sessions are limited to 10 minutes.</p>
              </fieldset>
              <fieldset>
                <legend className="mb-2 text-sm font-medium">Corrections</legend>
                <div className="grid gap-2 sm:grid-cols-3">
                  {(Object.keys(correctionLabels) as CorrectionIntensity[]).map((c) => (
                    <button key={c} type="button" onClick={() => setForm({ ...form, correctionIntensity: c })} aria-pressed={form.correctionIntensity === c}
                      className={cn('cursor-pointer rounded-lg border p-3 text-left text-sm transition-colors', form.correctionIntensity === c ? 'border-primary bg-primary/5' : 'hover:bg-muted/50')}>
                      <span className="block font-semibold">{correctionLabels[c].label}</span>
                      <span className="text-xs text-muted-foreground">{correctionLabels[c].description}</span>
                    </button>
                  ))}
                </div>
              </fieldset>
              <fieldset>
                <legend className="mb-2 text-sm font-medium">What do you find difficult? <span className="font-normal text-muted-foreground">(optional)</span></legend>
                <div className="flex flex-wrap gap-2">
                  {difficulty.map((d) => <Chip key={d} active={form.difficultyAreas.includes(d)} onClick={() => toggle('difficultyAreas', d)}>{d}</Chip>)}
                </div>
              </fieldset>
            </section>
          )}

          {step === 3 && (
            <section className="space-y-6">
              <div className="space-y-1">
                <div className="mb-3 flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary"><ShieldCheck className="size-5" /></div>
                <h1 className="text-2xl font-bold">Your voice, your data</h1>
                <p className="text-sm text-muted-foreground">To give you feedback, VoxMentor needs to process what you say during a session.</p>
              </div>
              <ul className="space-y-3 text-sm">
                {[
                  'During a session, your speech is transcribed in real time by our voice partner (Agora) so the AI tutor can respond.',
                  'Final transcripts of your sessions are stored so we can generate your assessment and track progress. Audio is not recorded or stored by VoxMentor.',
                  'Transcripts are sent to our AI provider (Google Gemini) to generate feedback. VoxMentor never uses your transcripts for advertising.',
                  'You can delete all of your sessions, transcripts and reports at any time from Settings.',
                ].map((t) => <li key={t} className="flex gap-3"><Lock className="mt-0.5 size-4 shrink-0 text-primary" /><span className="text-muted-foreground">{t}</span></li>)}
              </ul>
              <Checkbox checked={form.transcriptConsent} onChange={(e) => setForm({ ...form, transcriptConsent: e.target.checked })}
                label={<span className="text-foreground">I consent to VoxMentor transcribing and storing my practice sessions to provide feedback.</span>} />
              {!form.transcriptConsent && <Alert variant="info">You can finish setup without consenting, but you'll need to give consent before starting a voice session.</Alert>}
              {error && <Alert variant="danger">{error}</Alert>}
            </section>
          )}

          <div className="mt-8 flex items-center justify-between gap-3 border-t pt-6">
            <Button variant="ghost" onClick={() => setStep((s) => s - 1)} disabled={step === 0}><ArrowLeft />Back</Button>
            {step < steps.length - 1 ? (
              <Button onClick={() => setStep((s) => s + 1)}>Continue<ArrowRight /></Button>
            ) : (
              <Button onClick={finish} loading={saving}>Finish setup<Check /></Button>
            )}
          </div>
        </Card>
        <button type="button" onClick={finish} className="mt-4 cursor-pointer self-center text-sm text-muted-foreground hover:text-foreground" disabled={saving}>
          Skip for now
        </button>
      </div>
    </div>
  )
}
