import type { ElementType, ReactNode } from 'react';
import { useScrollReveal } from '@design-system/hooks';
import { cn } from '@design-system/utilities';

interface RevealProps {
  children: ReactNode;
  as?: ElementType;
  /** Stagger a group of siblings — applied as a `transition-delay` in ms. */
  delayMs?: number;
  className?: string;
}

/** Fades + rises a section in once it scrolls into view. See `useScrollReveal`. */
export function Reveal({ children, as: Tag = 'div', delayMs = 0, className }: RevealProps) {
  const { ref, isVisible } = useScrollReveal<HTMLDivElement>();

  return (
    <Tag
      ref={ref}
      className={cn('reveal', isVisible && 'is-visible', className)}
      style={delayMs ? { transitionDelay: `${delayMs}ms` } : undefined}
    >
      {children}
    </Tag>
  );
}
