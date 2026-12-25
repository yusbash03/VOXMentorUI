import type { ReactNode } from 'react'
import { Lock } from 'lucide-react'
import { cn } from '@/utils/cn'

export function OptionCard({ selected, onSelect, title, description, disabled, locked, icon }: {
  selected: boolean; onSelect: () => void; title: string; description?: string; disabled?: boolean; locked?: boolean; icon?: ReactNode
}) {
  return (
    <button type="button" onClick={onSelect} disabled={disabled} aria-pressed={selected}
      className={cn('relative flex cursor-pointer flex-col gap-1 rounded-xl border p-3.5 text-left transition-all disabled:cursor-not-allowed disabled:opacity-50',
        selected ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'hover:border-primary/40 hover:bg-muted/40')}>
      <span className="flex items-center gap-2 text-sm font-semibold">{icon}{title}{locked && <Lock className="ml-auto size-3.5 text-muted-foreground" />}</span>
      {description && <span className="text-xs leading-snug text-muted-foreground">{description}</span>}
    </button>
  )
}
