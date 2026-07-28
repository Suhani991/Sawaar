import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@utils/cn';

type BadgeTone = 'gold' | 'neutral' | 'success' | 'danger';

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  children: ReactNode;
}

// `gold` is retained as the accent tone's name for API compatibility with
// existing callers; it now renders in the dusty-rose/clay editorial accent.
const TONE_CLASSES: Record<BadgeTone, string> = {
  gold: 'bg-rose-400/20 text-clay ring-1 ring-inset ring-clay/25',
  // text-charcoal (not text-stone) — stone-on-sand measures 4.10:1, failing WCAG AA for this widely-reused tag.
  neutral: 'bg-sand text-charcoal ring-1 ring-inset ring-beige',
  success: 'bg-sage/12 text-sage ring-1 ring-inset ring-sage/30',
  danger: 'bg-terracotta/12 text-terracotta ring-1 ring-inset ring-terracotta/30',
};

export function Badge({ tone = 'neutral', className, children, ...rest }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium',
        TONE_CLASSES[tone],
        className,
      )}
      {...rest}
    >
      {children}
    </span>
  );
}
