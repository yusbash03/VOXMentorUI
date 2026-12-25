import { cn } from '@/utils/cn'

/** Circular score indicator. `value` is 0–`max`; colour reflects the normalised score. */
export function ScoreRing({ value, max = 100, size = 120, stroke = 10, label, sublabel, className }: {
  value: number | null; max?: number; size?: number; stroke?: number; label?: string; sublabel?: string; className?: string
}) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const pct = value === null ? 0 : Math.max(0, Math.min(1, value / max))
  const color = pct >= 0.75 ? 'var(--success)' : pct >= 0.5 ? 'var(--primary)' : pct > 0 ? 'var(--warning)' : 'var(--muted-foreground)'
  return (
    <div className={cn('relative inline-flex items-center justify-center', className)} style={{ width: size, height: size }}
      role="img" aria-label={value === null ? 'No score' : `${label ?? 'Score'}: ${value} out of ${max}`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--muted)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - pct)} className="transition-[stroke-dashoffset] duration-700 ease-out" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display font-bold tabular-nums" style={{ fontSize: size * 0.28 }}>
          {value === null ? '—' : max === 9 ? value.toFixed(1) : Math.round(value)}
        </span>
        {sublabel && <span className="text-[11px] font-medium text-muted-foreground">{sublabel}</span>}
      </div>
    </div>
  )
}
