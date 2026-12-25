import { cva, type VariantProps } from 'class-variance-authority'
import type { HTMLAttributes } from 'react'
import { cn } from '@/utils/cn'

const badgeVariants = cva('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap [&_svg]:size-3', {
  variants: {
    variant: {
      default: 'bg-accent text-accent-foreground',
      primary: 'bg-primary text-primary-foreground',
      outline: 'border text-muted-foreground',
      success: 'bg-success-soft text-success',
      warning: 'bg-warning-soft text-[color-mix(in_oklch,var(--warning)_70%,black)]',
      danger: 'bg-danger-soft text-danger',
      muted: 'bg-muted text-muted-foreground',
    },
  },
  defaultVariants: { variant: 'default' },
})

export function Badge({ className, variant, ...props }: HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />
}
