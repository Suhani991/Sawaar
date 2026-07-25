import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@utils/cn';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

/** The editorial surface primitive — a solid warm-linen panel with a hairline
 * beige border. Every elevated panel in the app composes this (replaces the
 * retired glassmorphism card). */
export function Card({ className, children, ...rest }: CardProps) {
  return (
    <div className={cn('surface rounded-2xl p-6', className)} {...rest}>
      {children}
    </div>
  );
}
