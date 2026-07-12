import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@utils/cn';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

/** The glassmorphism surface primitive — every elevated panel in the app composes this. */
export function Card({ className, children, ...rest }: CardProps) {
  return (
    <div
      className={cn('glass-panel rounded-2xl p-6 shadow-xl shadow-black/30', className)}
      {...rest}
    >
      {children}
    </div>
  );
}
