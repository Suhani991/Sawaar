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
 *
 * The nav list is the only scrollable region: given a height by its parent
 * (the app shell hands it a full-viewport column), it takes the leftover
 * space and scrolls on its own, so a long item list never pushes `footer`
 * out of view. Without a height constraint — inside the mobile drawer, say
 * — `flex-1` is inert and the whole thing simply sizes to its content, so
 * both call sites can share one component.
 */
export function Sidebar({ items, footer, className }: SidebarProps) {
  return (
    <aside className={cn('flex w-60 shrink-0 flex-col p-4', className)}>
      {/* `min-h-0` lets this shrink below its content height — a flex item's
          default `min-height: auto` would otherwise refuse to scroll. The
          negative margin buys back room for the 2px offset focus ring, which
          a scroll container would clip at its own edge. */}
      <div className="-mx-2 flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-2">
        {items.map((item) => (
          <Link
            key={item.href}
            to={item.href}
            aria-current={item.active ? 'page' : undefined}
            className={cn(
              'flex shrink-0 items-center gap-3 rounded-xl border px-3 py-2.5 text-sm font-medium transition-all duration-200',
              item.active
                ? 'border-rose-300/70 bg-rose-200/45 text-clay shadow-whisper'
                : 'border-transparent text-charcoal hover:bg-sand',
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
      </div>
      {footer && <div className="shrink-0 pt-4">{footer}</div>}
    </aside>
  );
}
