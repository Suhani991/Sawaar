import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@design-system/utilities';
import { Icon } from './Icon';

interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  className?: string;
}

/** Builds a compact page-number list with ellipses, e.g. `1 … 4 5 [6] 7 8 … 20`. */
function buildPageList(page: number, totalPages: number): Array<number | 'ellipsis'> {
  const delta = 1;
  const range: Array<number | 'ellipsis'> = [];
  const start = Math.max(2, page - delta);
  const end = Math.min(totalPages - 1, page + delta);

  range.push(1);
  if (start > 2) range.push('ellipsis');
  for (let i = start; i <= end; i++) range.push(i);
  if (end < totalPages - 1) range.push('ellipsis');
  if (totalPages > 1) range.push(totalPages);

  return range;
}

export function Pagination({ page, totalPages, onPageChange, className }: PaginationProps) {
  if (totalPages <= 1) return null;

  return (
    <nav aria-label="Pagination" className={cn('flex items-center justify-center gap-1', className)}>
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        aria-label="Previous page"
        className="flex h-8 w-8 items-center justify-center rounded-full text-charcoal transition-colors duration-150 hover:bg-sand disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Icon icon={ChevronLeft} size="sm" />
      </button>

      {buildPageList(page, totalPages).map((entry, index) =>
        entry === 'ellipsis' ? (
          <span key={`ellipsis-${index}`} className="px-1 text-sm text-stone">
            …
          </span>
        ) : (
          <button
            key={entry}
            type="button"
            onClick={() => onPageChange(entry)}
            aria-current={entry === page ? 'page' : undefined}
            className={cn(
              'flex h-8 w-8 items-center justify-center rounded-full text-sm transition-colors duration-150',
              entry === page ? 'bg-charcoal text-ivory' : 'text-charcoal hover:bg-sand',
            )}
          >
            {entry}
          </button>
        ),
      )}

      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
        aria-label="Next page"
        className="flex h-8 w-8 items-center justify-center rounded-full text-charcoal transition-colors duration-150 hover:bg-sand disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Icon icon={ChevronRight} size="sm" />
      </button>
    </nav>
  );
}
