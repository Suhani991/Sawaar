import { cn } from '@design-system/utilities';

interface SkeletonProps {
  className?: string;
}

/** A loading placeholder block. Compose shapes with className (e.g. `h-40 w-full rounded-2xl` for an image, `h-3 w-2/3` for a text line). */
export function Skeleton({ className }: SkeletonProps) {
  return <div className={cn('animate-pulse rounded-md bg-sand', className)} aria-hidden="true" />;
}

interface SkeletonTextProps {
  lines?: number;
  className?: string;
}

/** A quick multi-line text placeholder — the last line renders shorter, like real wrapped copy. */
export function SkeletonText({ lines = 3, className }: SkeletonTextProps) {
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      {Array.from({ length: lines }).map((_, index) => (
        <Skeleton key={index} className={cn('h-3', index === lines - 1 ? 'w-2/3' : 'w-full')} />
      ))}
    </div>
  );
}
