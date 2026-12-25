import { cn } from '@/utils/cn'

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={cn('size-8', className)} aria-hidden>
      <defs>
        <linearGradient id="vm-logo" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#4f46e5" />
          <stop offset="1" stopColor="#8b5cf6" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#vm-logo)" />
      <g fill="#fff">
        <rect x="14" y="26" width="5" height="12" rx="2.5" />
        <rect x="23" y="19" width="5" height="26" rx="2.5" />
        <rect x="32" y="14" width="5" height="36" rx="2.5" />
        <rect x="41" y="21" width="5" height="22" rx="2.5" />
        <rect x="50" y="28" width="4" height="8" rx="2" />
      </g>
    </svg>
  )
}

export function Logo({ className, inverted }: { className?: string; inverted?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <LogoMark />
      <span className={cn('font-display text-lg font-bold tracking-tight', inverted ? 'text-white' : 'text-foreground')}>
        VoxMentor<span className="text-gradient"> AI</span>
      </span>
    </span>
  )
}
