import { useId } from 'react';
import { cn } from '@design-system/utilities';

interface FabricTextureProps {
  className?: string;
}

/**
 * A faint diagonal weave — position `absolute inset-0` inside a
 * `relative`-positioned section to lay it over a background. Kept at low
 * stroke-opacity so it reads as texture, never a visible graphic.
 */
export function FabricTexture({ className }: FabricTextureProps) {
  const patternId = useId();

  return (
    <svg className={cn('pointer-events-none absolute inset-0 h-full w-full text-beige', className)} aria-hidden="true">
      <defs>
        <pattern id={patternId} width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="10" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${patternId})`} />
    </svg>
  );
}
