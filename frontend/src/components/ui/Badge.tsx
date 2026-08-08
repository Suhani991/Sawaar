import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@utils/cn';

type BadgeTone = 'gold' | 'neutral' | 'success' | 'danger';

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  children: ReactNode;
}

// `gold` is retained as the accent tone's name for API compatibility with
// existing callers; it now renders in the dusty-rose/clay editorial accent.
//
// Fill percentages are held deliberately low and paired with a slightly
// stronger inset ring: a chip reads as a pressed, outlined label rather than
// a saturated pill, which is what keeps a row of them looking editorial
// instead of like status badges on a dashboard.
const TONE_CLASSES: Record<BadgeTone, string> = {
  // rose-200/45 over linen resolves to ~#f7ebe9 — clay on that measures 4.9:1, clearing AA.
  gold: 'bg-rose-200/45 text-clay ring-1 ring-inset ring-rose-300/70',
  // text-charcoal (not text-stone) — stone-on-sand measures 4.10:1, failing WCAG AA for this widely-reused tag.
  neutral: 'bg-sand/60 text-charcoal ring-1 ring-inset ring-beige/80',
  success: 'bg-sage/10 text-sage ring-1 ring-inset ring-sage/35',
  danger: 'bg-terracotta/10 text-terracotta ring-1 ring-inset ring-terracotta/35',
};

export function Badge({ tone = 'neutral', className, children, ...rest }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium tracking-wide',
        TONE_CLASSES[tone],
        className,
      )}
      {...rest}
    >
      {children}
    </span>
  );
}
