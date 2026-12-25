import { BookOpenCheck, BriefcaseBusiness, MessagesSquare, type LucideIcon } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import type { AssessmentStatus, PracticeMode, SessionStatus } from '@/types/api'
import { cn } from '@/utils/cn'
import { modeLabels } from '@/utils/labels'

export const modeIcons: Record<PracticeMode, LucideIcon> = {
  Language: MessagesSquare,
  Ielts: BookOpenCheck,
  Interview: BriefcaseBusiness,
}

const modeTone: Record<PracticeMode, string> = {
  Language: 'bg-primary/10 text-primary',
  Ielts: 'bg-chart-2/15 text-chart-2',
  Interview: 'bg-chart-3/15 text-[color-mix(in_oklch,var(--chart-3)_70%,black)]',
}

export function ModeIcon({ mode, className }: { mode: PracticeMode; className?: string }) {
  const Icon = modeIcons[mode]
  return (
    <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-lg', modeTone[mode], className)} title={modeLabels[mode]}>
      <Icon className="size-4.5" />
    </span>
  )
}

export function SessionStatusBadge({ status }: { status: SessionStatus }) {
  const map: Record<SessionStatus, { v: 'success' | 'danger' | 'muted' | 'warning' | 'default'; label: string }> = {
    Created: { v: 'muted', label: 'Created' },
    Starting: { v: 'warning', label: 'Starting' },
    Active: { v: 'default', label: 'Live' },
    Ending: { v: 'warning', label: 'Ending' },
    Completed: { v: 'success', label: 'Completed' },
    Failed: { v: 'danger', label: 'Failed' },
    Cancelled: { v: 'muted', label: 'Cancelled' },
  }
  const { v, label } = map[status]
  return <Badge variant={v}>{label}</Badge>
}

export function AssessmentStatusBadge({ status }: { status: AssessmentStatus | null }) {
  if (!status) return null
  const map: Record<AssessmentStatus, { v: 'success' | 'danger' | 'muted' | 'warning' | 'default'; label: string }> = {
    Pending: { v: 'warning', label: 'Report queued' },
    Processing: { v: 'warning', label: 'Analysing' },
    Completed: { v: 'success', label: 'Report ready' },
    Failed: { v: 'danger', label: 'Report failed' },
    Skipped: { v: 'muted', label: 'Too short to score' },
  }
  const { v, label } = map[status]
  return <Badge variant={v}>{label}</Badge>
}
