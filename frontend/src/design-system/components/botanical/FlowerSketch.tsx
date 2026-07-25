import { cn } from '@design-system/utilities';

interface FlowerSketchProps {
  className?: string;
  size?: number;
}

/**
 * A fine-line, five-petal flower sketch — the decorative accent seen at the
 * hero's corner and beside "Top Strengths" in the reference image. Stroke
 * only, `currentColor`-driven so callers tint it with a text-color utility
 * (defaults to a whisper of dusty rose). Decorative only — always
 * `aria-hidden`, never load-bearing content.
 */
export function FlowerSketch({ className, size = 96 }: FlowerSketchProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 96 96"
      fill="none"
      className={cn('text-rose-300', className)}
      aria-hidden="true"
    >
      <path d="M48 88C48 88 44 60 48 42" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
      <path d="M48 62C48 62 37 65 32 74" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
      <ellipse cx="48" cy="24" rx="9" ry="14" stroke="currentColor" strokeWidth="1" transform="rotate(0 48 24)" />
      <ellipse cx="48" cy="24" rx="9" ry="14" stroke="currentColor" strokeWidth="1" transform="rotate(72 48 24)" />
      <ellipse cx="48" cy="24" rx="9" ry="14" stroke="currentColor" strokeWidth="1" transform="rotate(144 48 24)" />
      <ellipse cx="48" cy="24" rx="9" ry="14" stroke="currentColor" strokeWidth="1" transform="rotate(216 48 24)" />
      <ellipse cx="48" cy="24" rx="9" ry="14" stroke="currentColor" strokeWidth="1" transform="rotate(288 48 24)" />
      <circle cx="48" cy="24" r="3" stroke="currentColor" strokeWidth="1" />
    </svg>
  );
}
