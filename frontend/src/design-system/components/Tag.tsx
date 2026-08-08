import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import { cn } from '@design-system/utilities';
import { Icon } from './Icon';

interface TagProps {
  children: ReactNode;
  onRemove?: () => void;
  className?: string;
}

/**
 * A categorical/metadata pill (fabric, category, filter chip) — sand
 * background, charcoal text, matching the tag rows under feed posts and
 * "Top Strengths" in the reference image. Distinct from `Badge`
 * (`@components/ui/Badge`), which conveys *status* via a tone (success/
 * warning/error/accent) rather than a plain category label.
 */
export function Tag({ children, onRemove, className }: TagProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full bg-sand/60 px-3 py-1 text-xs tracking-wide text-charcoal ring-1 ring-inset ring-beige/80',
        className,
      )}
    >
      {children}
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label="Remove"
          className="text-stone transition-colors duration-150 hover:text-clay"
        >
          <Icon icon={X} size="xs" />
        </button>
      )}
    </span>
  );
}
