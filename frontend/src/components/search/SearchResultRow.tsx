import { Link } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';
import { Icon } from '@design-system/components';
import { cn } from '@design-system/utilities';

interface SearchResultRowProps {
  id?: string;
  to: string;
  title: string;
  subtitle?: string;
  imageUrl?: string | null;
  icon?: LucideIcon;
  /** Driven by the panel's roving keyboard index — highlights this row without moving DOM focus off the search input. */
  active?: boolean;
  onClick?: () => void;
  onMouseEnter?: () => void;
}

/** A single compact row in the search panel — full Card components (JobCard, PortfolioCard, ...) are for grid results pages, not a tight preview list. */
export function SearchResultRow({
  id,
  to,
  title,
  subtitle,
  imageUrl,
  icon,
  active,
  onClick,
  onMouseEnter,
}: SearchResultRowProps) {
  return (
    <Link
      id={id}
      to={to}
      onClick={onClick}
      onMouseEnter={onMouseEnter}
      role="option"
      aria-selected={active}
      data-search-row
      className={cn(
        // The panel itself sits on `.surface` (linen) — a `bg-linen` highlight
        // here would be invisible against its own background, so the
        // highlighted/hover states step down to `sand` for real contrast.
        'flex items-center gap-3 rounded-xl px-2.5 py-2.5 text-left transition-colors duration-100',
        active ? 'bg-sand text-charcoal' : 'text-charcoal hover:bg-sand/70',
      )}
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-sand text-clay">
        {imageUrl ? (
          <img src={imageUrl} alt="" className="h-full w-full object-cover" aria-hidden="true" />
        ) : (
          icon && <Icon icon={icon} size="sm" />
        )}
      </div>
      <div className="min-w-0">
        <p className="truncate text-sm text-charcoal">{title}</p>
        {subtitle && <p className="truncate text-xs text-stone">{subtitle}</p>}
      </div>
    </Link>
  );
}
