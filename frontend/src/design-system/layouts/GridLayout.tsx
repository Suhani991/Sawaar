import type { ReactNode } from 'react';
import { cn } from '@design-system/utilities';

type GridColumns = 2 | 3 | 4;

const COLUMN_CLASS: Record<GridColumns, string> = {
  2: 'sm:grid-cols-2',
  3: 'sm:grid-cols-2 lg:grid-cols-3',
  4: 'sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4',
};

interface GridLayoutProps {
  columns?: GridColumns;
  gap?: 'compact' | 'default';
  children: ReactNode;
  className?: string;
}

/** A responsive card grid — portfolio grids, feed columns, job listings. Mobile always single-column. */
export function GridLayout({ columns = 3, gap = 'default', children, className }: GridLayoutProps) {
  return (
    <div className={cn('grid grid-cols-1', COLUMN_CLASS[columns], gap === 'compact' ? 'gap-4' : 'gap-6', className)}>
      {children}
    </div>
  );
}
