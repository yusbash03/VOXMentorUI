import { AlertCircle, CheckCircle2, Info, Loader2, TriangleAlert, X, type LucideIcon } from 'lucide-react'
import { useEffect, useRef, type HTMLAttributes, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '@/utils/cn'
import { Button } from './button'

export function Skeleton({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('animate-pulse rounded-md bg-muted', className)} aria-hidden {...props} />
}

export function Spinner({ className, label = 'Loading' }: { className?: string; label?: string }) {
  return <Loader2 className={cn('size-5 animate-spin text-primary', className)} role="status" aria-label={label} />
}

export function PageLoader({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-sm text-muted-foreground">
      <Spinner className="size-7" />
      {label}
    </div>
  )
}

export function Progress({ value, max = 100, className, indicatorClassName, label }: { value: number; max?: number; className?: string; indicatorClassName?: string; label?: string }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100))
  return (
    <div className={cn('h-2 w-full overflow-hidden rounded-full bg-muted', className)} role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={max} aria-label={label}>
      <div className={cn('h-full rounded-full bg-primary transition-[width] duration-500', indicatorClassName)} style={{ width: `${pct}%` }} />
    </div>
  )
}

const alertStyles = {
  info: { icon: Info, cls: 'border-primary/20 bg-accent/60 text-accent-foreground' },
  success: { icon: CheckCircle2, cls: 'border-success/25 bg-success-soft text-success' },
  warning: { icon: TriangleAlert, cls: 'border-warning/30 bg-warning-soft text-[color-mix(in_oklch,var(--warning)_60%,black)]' },
  danger: { icon: AlertCircle, cls: 'border-danger/25 bg-danger-soft text-danger' },
} satisfies Record<string, { icon: LucideIcon; cls: string }>

export function Alert({ variant = 'info', title, children, action, className }: {
  variant?: keyof typeof alertStyles; title?: ReactNode; children?: ReactNode; action?: ReactNode; className?: string
}) {
  const { icon: Icon, cls } = alertStyles[variant]
  return (
    <div role={variant === 'danger' ? 'alert' : 'status'} className={cn('flex gap-3 rounded-lg border p-3.5 text-sm', cls, className)}>
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <div className="flex-1 space-y-1">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className="text-foreground/80">{children}</div>}
      </div>
      {action && <div className="shrink-0 self-center">{action}</div>}
    </div>
  )
}

export function EmptyState({ icon: Icon, title, description, action, className }: { icon: LucideIcon; title: string; description?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed px-6 py-12 text-center', className)}>
      <div className="flex size-12 items-center justify-center rounded-full bg-accent text-accent-foreground"><Icon className="size-5" /></div>
      <div className="space-y-1">
        <p className="font-semibold">{title}</p>
        {description && <p className="mx-auto max-w-sm text-sm text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  )
}

export function ErrorState({ error, onRetry, title = "We couldn't load this" }: { error: unknown; onRetry?: () => void; title?: string }) {
  const message = error instanceof Error ? error.message : 'Please try again.'
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-danger/20 bg-danger-soft/50 px-6 py-10 text-center">
      <AlertCircle className="size-6 text-danger" />
      <div className="space-y-1">
        <p className="font-semibold">{title}</p>
        <p className="text-sm text-muted-foreground">{message}</p>
      </div>
      {onRetry && <Button variant="outline" size="sm" onClick={onRetry}>Try again</Button>}
    </div>
  )
}

/** Accessible modal: Esc and backdrop close, focus moves into the dialog and returns on close. */
export function Dialog({ open, onClose, title, description, children, footer, size = 'md' }: {
  open: boolean; onClose: () => void; title: ReactNode; description?: ReactNode; children?: ReactNode; footer?: ReactNode; size?: 'sm' | 'md' | 'lg'
}) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const previous = document.activeElement as HTMLElement | null
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    const t = setTimeout(() => ref.current?.querySelector<HTMLElement>('input,select,textarea,button:not([data-close])')?.focus(), 0)
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', onKey); clearTimeout(t); document.body.style.overflow = ''; previous?.focus() }
  }, [open, onClose])
  if (!open) return null
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center">
      <div className="absolute inset-0 bg-navy/50 backdrop-blur-sm animate-in fade-in" onClick={onClose} aria-hidden />
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby="dialog-title"
        className={cn('relative w-full rounded-2xl border bg-card shadow-[var(--shadow-lift)] animate-in fade-in zoom-in-95 slide-in-from-bottom-2',
          size === 'sm' ? 'max-w-sm' : size === 'lg' ? 'max-w-2xl' : 'max-w-lg')}>
        <div className="flex items-start justify-between gap-4 p-5 pb-2">
          <div className="space-y-1">
            <h2 id="dialog-title" className="text-lg font-semibold">{title}</h2>
            {description && <p className="text-sm text-muted-foreground">{description}</p>}
          </div>
          <Button data-close variant="ghost" size="icon-sm" onClick={onClose} aria-label="Close"><X /></Button>
        </div>
        {children && <div className="px-5 py-3">{children}</div>}
        {footer && <div className="flex flex-col-reverse gap-2 border-t p-4 sm:flex-row sm:justify-end">{footer}</div>}
      </div>
    </div>,
    document.body,
  )
}
