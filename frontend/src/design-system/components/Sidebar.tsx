import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '@design-system/utilities';
import { Icon } from './Icon';

export interface SidebarItem {
  label: string;
  href: string;
  icon: LucideIcon;
  active?: boolean;
  badge?: number;
}

interface SidebarProps {
  items: SidebarItem[];
  footer?: ReactNode;
  className?: string;
}

/**
 * A generic icon+label vertical nav — matches the reference image's left
 * rail (active item gets a rose tint, others charcoal). `footer` is a slot
 * for anything below the nav list (an upsell card, a botanical accent, an
 * account summary) so this component stays a plain nav-list primitive.
 */
export function Sidebar({ items, footer, className }: SidebarProps) {
  return (
    <aside className={cn('flex w-60 shrink-0 flex-col gap-1 p-4', className)}>
      {items.map((item) => (
        <Link
          key={item.href}
          to={item.href}
          aria-current={item.active ? 'page' : undefined}
          className={cn(
            'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors duration-150',
            item.active ? 'bg-rose-400/15 text-clay' : 'text-charcoal hover:bg-sand',
          )}
        >
          <Icon icon={item.icon} size="md" className={item.active ? 'text-clay' : 'text-stone'} />
          <span className="flex-1">{item.label}</span>
          {typeof item.badge === 'number' && item.badge > 0 && (
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-400/20 px-1.5 text-xs font-semibold text-clay">
              {item.badge}
            </span>
          )}
        </Link>
      ))}
      {footer && <div className="mt-auto pt-4">{footer}</div>}
    </aside>
  );
}
