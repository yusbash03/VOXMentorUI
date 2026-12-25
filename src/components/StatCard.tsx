import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Card } from '@/components/ui/card'
import { cn } from '@/utils/cn'

export function StatCard({ icon: Icon, label, value, hint, tone = 'primary', className }: {
  icon: LucideIcon; label: string; value: ReactNode; hint?: ReactNode; tone?: 'primary' | 'violet' | 'success' | 'warning'; className?: string
}) {
  const tones = {
    primary: 'bg-primary/10 text-primary',
    violet: 'bg-chart-2/15 text-chart-2',
    success: 'bg-success-soft text-success',
    warning: 'bg-warning-soft text-[color-mix(in_oklch,var(--warning)_70%,black)]',
  }
  return (
    <Card className={cn('p-4', className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <p className="text-xs font-medium text-muted-foreground">{label}</p>
          <p className="font-display text-2xl font-bold tabular-nums">{value}</p>
          {hint && <p className="truncate text-xs text-muted-foreground">{hint}</p>}
        </div>
        <div className={cn('flex size-9 shrink-0 items-center justify-center rounded-lg', tones[tone])}><Icon className="size-4.5" /></div>
      </div>
    </Card>
  )
}
