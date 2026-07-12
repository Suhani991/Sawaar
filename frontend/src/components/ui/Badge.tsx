import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@utils/cn';

type BadgeTone = 'gold' | 'neutral' | 'success' | 'danger';

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  children: ReactNode;
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  gold: 'bg-gold-500/15 text-gold-300 ring-1 ring-inset ring-gold-500/30',
  neutral: 'bg-obsidian-600/60 text-ivory-200 ring-1 ring-inset ring-ivory-600/20',
  success: 'bg-emerald-500/15 text-emerald-300 ring-1 ring-inset ring-emerald-500/30',
  danger: 'bg-red-500/15 text-red-300 ring-1 ring-inset ring-red-500/30',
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
