import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@design-system/utilities';
import { FlowerSketch } from './botanical/FlowerSketch';
import { Icon } from './Icon';

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

/**
 * A near-imperceptible `FlowerSketch` sits centered behind the icon —
 * `pointer-events-none`, `aria-hidden`, at the same low opacity as every
 * other decorative sketch in the app. An empty state should still feel
 * handcrafted, not like a blank error screen.
 */
export function EmptyState({ icon: IconComponent, title, description, action, className }: EmptyStateProps) {
  return (
    <div className={cn('relative flex flex-col items-center gap-3 px-6 py-16 text-center', className)}>
      <FlowerSketch
        size={180}
        className="pointer-events-none absolute left-1/2 top-6 -translate-x-1/2 text-rose-300/[0.08]"
      />
      {IconComponent && (
        <span className="relative flex h-12 w-12 items-center justify-center rounded-full bg-sand text-stone">
          <Icon icon={IconComponent} size="lg" />
        </span>
      )}
      <p className="relative font-display text-lg text-charcoal">{title}</p>
      {description && <p className="relative max-w-sm text-sm text-stone">{description}</p>}
      {action}
    </div>
  );
}
