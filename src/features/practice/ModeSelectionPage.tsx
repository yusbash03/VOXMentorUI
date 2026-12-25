import { ArrowRight, BookOpenCheck, BriefcaseBusiness, Check, Lock, MessagesSquare, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PageHeader } from '@/components/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Alert } from '@/components/ui/feedback'
import { useMeta, useSubscription } from '@/hooks/queries'
import type { PracticeMode } from '@/types/api'
import { cn } from '@/utils/cn'

const modes: { mode: PracticeMode; path: string; icon: LucideIcon; title: string; tagline: string; points: string[]; accent: string }[] = [
  {
    mode: 'Language', path: 'language', icon: MessagesSquare, title: 'Everyday language',
    tagline: 'Natural conversations with gentle, in-flow corrections.',
    points: ['8 real-life scenarios', 'CEFR levels A1–C2', 'Choose how much you are corrected'],
    accent: 'from-primary to-indigo-400',
  },
  {
    mode: 'Ielts', path: 'ielts', icon: BookOpenCheck, title: 'IELTS Speaking',
    tagline: 'A timed Part 1–3 simulation with a strict, neutral examiner.',
    points: ['Part 1, cue card and discussion', 'Practice band estimate', 'Criteria-based feedback'],
    accent: 'from-violet-500 to-fuchsia-400',
  },
  {
    mode: 'Interview', path: 'interview', icon: BriefcaseBusiness, title: 'Interview practice',
    tagline: 'Realistic mock interviews tailored to your target role.',
    points: ['HR, behavioural, technical & more', 'Follow-up questions', 'STAR-structured feedback'],
    accent: 'from-sky-500 to-cyan-400',
  },
]

export function ModeSelectionPage() {
  const { data: sub } = useSubscription()
  const { data: meta } = useMeta()
  return (
    <>
      <PageHeader eyebrow="Practice" title="What do you want to practise today?" description="Every session is a live voice conversation. Speak naturally — you can interrupt your tutor at any time." />
      {meta && !meta.realtimeAvailable && (
        <Alert variant="warning" className="mb-6" title="Voice sessions are unavailable">The real-time voice service is not configured on this server yet.</Alert>
      )}
      <div className="grid gap-5 md:grid-cols-3">
        {modes.map(({ mode, path, icon: Icon, title, tagline, points, accent }) => {
          const locked = sub ? !sub.plan.allowedModes.includes(mode) : false
          return (
            <Card key={mode} className="group relative flex flex-col overflow-hidden transition-all hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)]">
              <div className={cn('h-1.5 bg-gradient-to-r', accent)} />
              <div className="flex flex-1 flex-col gap-5 p-6">
                <div className="flex items-start justify-between">
                  <span className={cn('flex size-12 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-lg', accent)}><Icon className="size-6" /></span>
                  {locked && <Badge variant="muted"><Lock />Premium</Badge>}
                </div>
                <div className="space-y-1.5">
                  <h2 className="text-lg font-bold">{title}</h2>
                  <p className="text-sm text-muted-foreground">{tagline}</p>
                </div>
                <ul className="flex-1 space-y-2 text-sm">
                  {points.map((p) => <li key={p} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-success" />{p}</li>)}
                </ul>
                <Link to={locked ? '/subscription' : `/practice/${path}`}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary after:absolute after:inset-0 group-hover:gap-2.5 transition-all">
                  {locked ? 'Unlock with Premium' : 'Set up session'}<ArrowRight className="size-4" />
                </Link>
              </div>
            </Card>
          )
        })}
      </div>
    </>
  )
}
