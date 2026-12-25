import {
  ArrowRight, BarChart3, BookOpenCheck, BriefcaseBusiness, Check, Hand, Lightbulb, MessagesSquare, Mic, Quote, ShieldCheck,
  Sparkles, Target, Zap, type LucideIcon,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { LogoMark } from '@/components/brand/Logo'
import { Badge } from '@/components/ui/badge'
import { buttonVariants } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { usePlans } from '@/hooks/queries'
import type { Plan } from '@/types/api'
import { cn } from '@/utils/cn'
import { formatMoney } from '@/utils/format'

type PreviewKey = 'language' | 'ielts' | 'interview'

const previews: Record<PreviewKey, { label: string; agent: string; state: string; lines: { who: 'agent' | 'you'; text: string }[] }> = {
  language: {
    label: 'Everyday language',
    agent: 'Language tutor',
    state: 'Listening',
    lines: [
      { who: 'agent', text: 'Hi! How was your weekend?' },
      { who: 'you', text: 'It was good. Yesterday I go to the market with my sister.' },
      { who: 'agent', text: 'Sounds fun! A more natural way to say that is: “Yesterday I went to the market.” What did you buy?' },
    ],
  },
  ielts: {
    label: 'IELTS Speaking',
    agent: 'IELTS examiner',
    state: 'Speaking',
    lines: [
      { who: 'agent', text: 'Now I’m going to give you a topic. Describe a place you visited that you found interesting.' },
      { who: 'you', text: 'I would like to talk about Zanzibar, which I visited two years ago…' },
      { who: 'agent', text: 'Thank you. Why do you think people enjoy visiting historical places?' },
    ],
  },
  interview: {
    label: 'Interview practice',
    agent: 'Interviewer',
    state: 'Thinking',
    lines: [
      { who: 'agent', text: 'Tell me about a time you had to meet a tight deadline.' },
      { who: 'you', text: 'In my final-year project, our API integration broke two days before the demo…' },
      { who: 'agent', text: 'What exactly did you do, and what was the result?' },
    ],
  },
}

function ProductPreview() {
  const [tab, setTab] = useState<PreviewKey>('language')
  const p = previews[tab]
  return (
    <div className="relative">
      <div className="bg-navy-gradient overflow-hidden rounded-2xl border border-white/10 text-white shadow-[var(--shadow-lift)]">
        <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3">
          <LogoMark className="size-6" />
          <span className="flex-1 text-sm font-semibold">{p.label}</span>
          <Badge className="bg-white/10 text-white/80">Illustrative preview</Badge>
        </div>
        <div role="tablist" aria-label="Preview a practice mode" className="flex gap-1 border-b border-white/10 p-2">
          {(Object.keys(previews) as PreviewKey[]).map((k) => (
            <button key={k} role="tab" type="button" aria-selected={tab === k} onClick={() => setTab(k)}
              className={cn('flex-1 cursor-pointer rounded-md px-2 py-1.5 text-xs font-medium transition-colors',
                tab === k ? 'bg-white/15 text-white' : 'text-white/60 hover:text-white')}>
              {previews[k].label}
            </button>
          ))}
        </div>
        <div className="grid gap-4 p-4 sm:grid-cols-[9rem_1fr]">
          <div className="flex flex-col items-center justify-center gap-3 py-2">
            <div className="relative flex size-28 items-center justify-center">
              <span className="absolute inset-2 rounded-full bg-violet-500/25 animate-pulse" />
              <div className="size-20 rounded-full bg-[radial-gradient(circle_at_30%_25%,#c4b5fd,#6366f1_45%,#312e81_100%)] shadow-[0_0_60px_-10px_rgba(139,92,246,0.8)] animate-float" />
            </div>
            <div className="text-center">
              <p className="text-sm font-semibold">{p.agent}</p>
              <p className="text-xs text-white/60">{p.state}</p>
            </div>
          </div>
          <div key={tab} className="flex flex-col gap-2.5 animate-in fade-in duration-300">
            {p.lines.map((l, i) => (
              <div key={i} className={cn('flex flex-col', l.who === 'you' ? 'items-end' : 'items-start')}>
                <span className="px-1 text-[10px] font-semibold uppercase tracking-wide text-white/40">{l.who === 'you' ? 'You' : p.agent}</span>
                <p className={cn('max-w-[92%] rounded-2xl px-3 py-2 text-xs leading-relaxed sm:text-sm',
                  l.who === 'you' ? 'rounded-br-md bg-primary text-primary-foreground' : 'rounded-bl-md bg-white/10')}>{l.text}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="flex items-center justify-center gap-2 border-t border-white/10 py-3">
          {[Mic, Hand].map((Icon, i) => (
            <span key={i} className="flex size-9 items-center justify-center rounded-full bg-white/10"><Icon className="size-4" /></span>
          ))}
          <span className="flex size-9 items-center justify-center rounded-full bg-danger"><span className="h-0.5 w-3.5 rounded bg-white" /></span>
        </div>
      </div>
      <p className="mt-2 text-center text-xs text-muted-foreground">Sample conversation for illustration — real sessions are live voice conversations.</p>
    </div>
  )
}

const modes: { icon: LucideIcon; title: string; text: string; points: string[]; accent: string }[] = [
  { icon: MessagesSquare, title: 'Everyday language', text: 'Real-life conversations with corrections that don’t break the flow.', points: ['8 scenarios: travel, business, academic…', 'CEFR levels A1–C2', 'Gentle, balanced or detailed corrections'], accent: 'from-primary to-indigo-400' },
  { icon: BookOpenCheck, title: 'IELTS Speaking', text: 'A timed, three-part simulation with a neutral examiner.', points: ['Part 1, cue card and discussion', 'Practice band estimate', 'Feedback per assessment criterion'], accent: 'from-violet-500 to-fuchsia-400' },
  { icon: BriefcaseBusiness, title: 'Interview practice', text: 'Mock interviews tailored to the role you want.', points: ['HR, behavioural, technical and more', 'Realistic follow-up questions', 'STAR-structured feedback'], accent: 'from-sky-500 to-cyan-400' },
]

const steps = [
  { title: 'Choose a mode', text: 'Pick a scenario, exam part or target role, plus your level and session length.' },
  { title: 'Talk in real time', text: 'Your AI partner joins a live voice room. Speak naturally and interrupt whenever you like.' },
  { title: 'Get your report', text: 'Scores per skill, corrections quoting your own words and concrete next steps.' },
  { title: 'Track progress', text: 'Streaks, skill trends and recurring weaknesses turn into personalised practice.' },
]

const features: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: Zap, title: 'Low-latency voice', text: 'Built on Agora real-time audio, so conversations feel natural.' },
  { icon: Hand, title: 'Natural interruptions', text: 'Cut in mid-sentence, just like a real conversation.' },
  { icon: Quote, title: 'Evidence-based feedback', text: 'Every score is backed by quotes from what you actually said.' },
  { icon: Target, title: 'Personalised plans', text: 'Recurring mistakes become your next recommended session.' },
  { icon: BarChart3, title: 'Progress analytics', text: 'See fluency, grammar and vocabulary improve week by week.' },
  { icon: ShieldCheck, title: 'Private by design', text: 'No audio recording. Delete your transcripts at any time.' },
]

const sampleScores = [52, 58, 55, 63, 66, 71, 74]
const sampleSkills = [
  { label: 'Fluency', value: 72 },
  { label: 'Grammar', value: 61 },
  { label: 'Vocabulary', value: 68 },
  { label: 'Coherence', value: 75 },
]

function TrackingPreview() {
  const max = 100
  return (
    <Card className="p-5 sm:p-6">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold">Overall score</p>
          <p className="text-xs text-muted-foreground">Last 7 sessions</p>
        </div>
        <Badge variant="muted">Sample data</Badge>
      </div>
      <div className="flex h-36 items-end gap-2" aria-label="Sample chart of scores rising from 52 to 74" role="img">
        {sampleScores.map((v, i) => (
          <div key={i} className="flex flex-1 flex-col items-center gap-1">
            <span className="text-[10px] tabular-nums text-muted-foreground">{v}</span>
            <div className="w-full rounded-t-md bg-gradient-to-t from-primary to-chart-2" style={{ height: `${(v / max) * 100}%` }} />
          </div>
        ))}
      </div>
      <div className="mt-6 grid grid-cols-2 gap-4">
        {sampleSkills.map((s) => (
          <div key={s.label} className="space-y-1.5">
            <div className="flex justify-between text-xs"><span className="font-medium">{s.label}</span><span className="tabular-nums text-muted-foreground">{s.value}</span></div>
            <div className="h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${s.value}%` }} /></div>
          </div>
        ))}
      </div>
    </Card>
  )
}

function PlanCard({ plan }: { plan: Plan }) {
  const featured = plan.tier === 'Premium'
  const institutional = plan.tier === 'Institutional'
  return (
    <Card className={cn('relative flex flex-col p-6', featured && 'border-primary ring-1 ring-primary shadow-[var(--shadow-lift)]')}>
      {featured && <Badge variant="primary" className="absolute -top-2.5 left-6">Most popular</Badge>}
      <h3 className="text-lg font-bold">{plan.name}</h3>
      <p className="mt-3">
        {institutional && plan.priceMonthlyMinor === 0
          ? <span className="font-display text-3xl font-bold">Custom</span>
          : <><span className="font-display text-3xl font-bold">{formatMoney(plan.priceMonthlyMinor, plan.currency)}</span><span className="text-sm text-muted-foreground"> / month</span></>}
      </p>
      <p className="mt-1 text-xs text-muted-foreground">
        {plan.weeklySessionLimit === null ? 'Unlimited sessions' : `${plan.weeklySessionLimit} sessions per week`} · up to {plan.maxSessionMinutes} min each
      </p>
      <ul className="mt-5 flex-1 space-y-2 text-sm">
        {plan.features.map((f) => <li key={f} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-success" />{f}</li>)}
      </ul>
      <Link to="/register" className={cn(buttonVariants({ variant: featured ? 'default' : 'outline' }), 'mt-6 w-full')}>
        {institutional ? 'Get started' : plan.trialDays > 0 ? `Start ${plan.trialDays}-day free trial` : 'Start free'}
      </Link>
    </Card>
  )
}

function Pricing() {
  const { data, isLoading, error } = usePlans()
  if (isLoading) {
    return <div className="grid gap-5 md:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="h-96 animate-pulse rounded-xl bg-muted" />)}</div>
  }
  if (error || !data?.length) {
    return (
      <Card className="p-8 text-center text-sm text-muted-foreground">
        Pricing is unavailable right now. <Link to="/register" className="font-semibold text-primary hover:underline">Create a free account</Link> to see current plans.
      </Card>
    )
  }
  return <div className={cn('grid gap-5', data.length >= 3 ? 'md:grid-cols-3' : 'md:grid-cols-2')}>{data.map((p) => <PlanCard key={p.code} plan={p} />)}</div>
}

const faqs = [
  { q: 'Is this a real conversation or a chatbot?', a: 'It is a live voice conversation. Your AI partner joins a real-time audio room, listens, responds out loud and can be interrupted mid-sentence.' },
  { q: 'Is the IELTS band score official?', a: 'No. It is a practice estimate based on Fluency & Coherence, Lexical Resource and Grammatical Range & Accuracy. Pronunciation cannot be scored reliably from a transcript, so it is not included.' },
  { q: 'Do you measure how confident I sound?', a: 'No. We never claim to read emotions from your voice. Interview feedback describes only observable indicators in the transcript, such as hedging, filler words and how completely you answered.' },
  { q: 'Is my audio recorded?', a: 'VoxMentor does not record or store your audio. Final transcripts are saved so we can generate your report and track your progress.' },
  { q: 'Can I delete my data?', a: 'Yes. You can delete all your sessions, transcripts and reports, or your whole account, at any time from Settings → Privacy.' },
  { q: 'What do I need to start?', a: 'A modern browser, a microphone (headphones help) and a stable internet connection. No downloads required.' },
]

export function LandingPage() {
  return (
    <>
      {/* Hero */}
      <section className="bg-hero">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-24">
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
            <Badge><Sparkles />Real-time AI voice tutor</Badge>
            <h1 className="text-4xl font-extrabold leading-[1.1] sm:text-5xl">
              Speak with confidence. <span className="text-gradient">Practise out loud</span>, anytime.
            </h1>
            <p className="max-w-xl text-lg text-muted-foreground">
              Hold real conversations with an AI tutor for everyday language, IELTS Speaking and job interviews — then get feedback grounded in what you actually said.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link to="/register" className={buttonVariants({ size: 'lg' })}>Start practising free<ArrowRight /></Link>
              <a href="#how" className={buttonVariants({ size: 'lg', variant: 'outline' })}>See how it works</a>
            </div>
            <p className="text-sm text-muted-foreground">Free plan · 3 voice sessions a week · no card required</p>
          </div>
          <ProductPreview />
        </div>
      </section>

      {/* Modes */}
      <section id="modes" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto mb-12 max-w-2xl space-y-3 text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">Practice modes</p>
          <h2 className="text-3xl font-bold">One tutor, three ways to practise</h2>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {modes.map(({ icon: Icon, title, text, points, accent }) => (
            <Card key={title} className="overflow-hidden transition-all hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)]">
              <div className={cn('h-1.5 bg-gradient-to-r', accent)} />
              <div className="space-y-4 p-6">
                <span className={cn('flex size-11 items-center justify-center rounded-xl bg-gradient-to-br text-white', accent)}><Icon className="size-5" /></span>
                <div className="space-y-1.5">
                  <h3 className="text-lg font-bold">{title}</h3>
                  <p className="text-sm text-muted-foreground">{text}</p>
                </div>
                <ul className="space-y-2 text-sm">
                  {points.map((p) => <li key={p} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-success" />{p}</li>)}
                </ul>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="scroll-mt-20 border-y bg-card">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="mx-auto mb-12 max-w-2xl space-y-3 text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">How it works</p>
            <h2 className="text-3xl font-bold">From setup to feedback in minutes</h2>
          </div>
          <ol className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((s, i) => (
              <li key={s.title} className="space-y-3">
                <span className="flex size-10 items-center justify-center rounded-full bg-primary/10 font-display font-bold text-primary">{i + 1}</span>
                <h3 className="font-semibold">{s.title}</h3>
                <p className="text-sm text-muted-foreground">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto mb-12 max-w-2xl space-y-3 text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">Why VoxMentor</p>
          <h2 className="text-3xl font-bold">Built for real speaking practice</h2>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex gap-4 rounded-xl border bg-card p-5">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground"><Icon className="size-5" /></span>
              <div className="space-y-1">
                <h3 className="font-semibold">{title}</h3>
                <p className="text-sm text-muted-foreground">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Tracking */}
      <section className="border-y bg-card">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div className="space-y-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">Performance tracking</p>
            <h2 className="text-3xl font-bold">See exactly where you’re improving</h2>
            <p className="text-muted-foreground">Every session updates your skill profile. Recurring mistakes — like tense errors or filler words — become targeted recommendations for your next conversation.</p>
            <ul className="space-y-3 text-sm">
              {['Skill-by-skill scores and trends', 'Streaks and weekly practice goals', 'Corrections linked to your own sentences'].map((t) => (
                <li key={t} className="flex gap-2"><Lightbulb className="mt-0.5 size-4 shrink-0 text-chart-2" />{t}</li>
              ))}
            </ul>
          </div>
          <TrackingPreview />
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto mb-12 max-w-2xl space-y-3 text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">Pricing</p>
          <h2 className="text-3xl font-bold">Start free, upgrade when you’re ready</h2>
          <p className="text-muted-foreground">Payments run in sandbox mode during the beta — no real charges are made.</p>
        </div>
        <Pricing />
      </section>

      {/* FAQ */}
      <section id="faq" className="scroll-mt-20 border-t bg-card">
        <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
          <h2 className="mb-8 text-center text-3xl font-bold">Frequently asked questions</h2>
          <div className="divide-y rounded-xl border bg-background">
            {faqs.map((f) => (
              <details key={f.q} className="group px-5 py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <span className="text-xl leading-none text-muted-foreground transition-transform group-open:rotate-45" aria-hidden>+</span>
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="px-4 py-20 sm:px-6 lg:px-8">
        <div className="bg-navy-gradient mx-auto flex max-w-5xl flex-col items-center gap-6 rounded-3xl px-6 py-14 text-center text-white">
          <h2 className="max-w-2xl text-3xl font-bold sm:text-4xl">Your next conversation is one click away</h2>
          <p className="max-w-xl text-white/70">Create a free account and have your first voice session in under a minute.</p>
          <Link to="/register" className={buttonVariants({ size: 'lg', variant: 'white' })}>Start practising free<ArrowRight /></Link>
        </div>
      </section>
    </>
  )
}
