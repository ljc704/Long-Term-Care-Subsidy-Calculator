import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold whitespace-nowrap transition-colors',
  {
    variants: {
      variant: {
        neutral: 'bg-[var(--surface-muted)] text-[var(--ink-secondary)]',
        primary: 'bg-[var(--primary-soft)] text-[var(--primary-ink)]',
        warn: 'bg-[var(--warn-soft)] text-[var(--warn)] border border-[var(--warn-line)]',
        danger: 'bg-[var(--danger-soft)] text-[var(--danger)] border border-[var(--danger-line)]',
        outline: 'border border-[var(--line)] text-[var(--ink-secondary)] bg-[var(--surface)]',
      },
    },
    defaultVariants: {
      variant: 'neutral',
    },
  }
)

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />
}
