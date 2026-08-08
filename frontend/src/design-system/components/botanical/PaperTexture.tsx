import { useId } from 'react';
import { cn } from '@design-system/utilities';

interface PaperTextureProps {
  className?: string;
  /** Defaults to a near-imperceptible grain — raise cautiously, it overpowers content quickly. */
  opacity?: number;
}

/** A subtle paper-grain overlay via `feTurbulence` — position `absolute inset-0` inside a `relative` section. */
export function PaperTexture({ className, opacity = 0.042 }: PaperTextureProps) {
  const filterId = useId();

  return (
    <svg className={cn('pointer-events-none absolute inset-0 h-full w-full', className)} aria-hidden="true">
      <filter id={filterId}>
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} stitchTiles="stitch" />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width="100%" height="100%" filter={`url(#${filterId})`} opacity={opacity} />
    </svg>
  );
}
