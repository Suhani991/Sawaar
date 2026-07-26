import type { LucideIcon } from 'lucide-react';
import { cn } from '@design-system/utilities';

export type IconSize = 'xs' | 'sm' | 'md' | 'lg';

/** px sizes for each named tier — thin/elegant per the design philosophy. */
const SIZE_PX: Record<IconSize, number> = { xs: 14, sm: 16, md: 20, lg: 24 };

interface IconProps {
  icon: LucideIcon;
  size?: IconSize;
  /** Thin by default (1.5) — never Lucide's bolder default of 2. */
  strokeWidth?: number;
  className?: string;
  /** Provide only when the icon conveys meaning on its own (no adjacent text label). */
  'aria-label'?: string;
  /** For a filled "active" state (e.g. a liked heart) — omit for the default outline look. */
  fill?: string;
}

/**
 * The one way Lucide icons enter the app — enforces consistent sizing and a
 * thin stroke so icons read as line-art, not bold glyphs. Purely decorative
 * icons (the common case, sitting next to a text label) are hidden from
 * assistive tech automatically; pass `aria-label` for icon-only buttons.
 */
export function Icon({ icon: LucideIconComponent, size = 'md', strokeWidth = 1.5, className, fill, ...rest }: IconProps) {
  const ariaLabel = rest['aria-label'];
  return (
    <LucideIconComponent
      size={SIZE_PX[size]}
      strokeWidth={strokeWidth}
      fill={fill}
      className={cn('shrink-0', className)}
      aria-hidden={ariaLabel ? undefined : true}
      aria-label={ariaLabel}
    />
  );
}
