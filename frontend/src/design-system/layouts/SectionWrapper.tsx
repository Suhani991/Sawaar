import type { ReactNode } from 'react';
import { cn } from '@design-system/utilities';

interface SectionWrapperProps {
  eyebrow?: string;
  title?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}

/** A section's vertical rhythm + optional heading/action row — the "For You" + tabs + sort pattern. */
export function SectionWrapper({ eyebrow, title, action, children, className }: SectionWrapperProps) {
  return (
    <section className={cn('flex flex-col gap-6 py-8 md:py-12', className)}>
      {(title || action) && (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            {eyebrow && <p className="text-eyebrow">{eyebrow}</p>}
            {title && <h2 className="font-display text-2xl text-charcoal">{title}</h2>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}
