import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@design-system/utilities';
import { Icon } from './Icon';

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ icon: IconComponent, title, description, action, className }: EmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-center gap-3 px-6 py-16 text-center', className)}>
      {IconComponent && (
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-sand text-stone">
          <Icon icon={IconComponent} size="lg" />
        </span>
      )}
      <p className="font-display text-lg text-charcoal">{title}</p>
      {description && <p className="max-w-sm text-sm text-stone">{description}</p>}
      {action}
    </div>
  );
}
