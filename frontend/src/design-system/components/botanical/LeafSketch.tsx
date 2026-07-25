import { cn } from '@design-system/utilities';

interface LeafSketchProps {
  className?: string;
  size?: number;
}

/** A fine-line single-leaf sketch with a center vein — pairs with `FlowerSketch` as a secondary botanical accent. */
export function LeafSketch({ className, size = 64 }: LeafSketchProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={cn('text-olive-400', className)}
      aria-hidden="true"
    >
      <path d="M8 56C8 56 8 24 32 8C56 24 56 56 32 56" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
      <path d="M32 8L32 56" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
    </svg>
  );
}
