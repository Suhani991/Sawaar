import { Link } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';
import { Icon } from '@design-system/components';

interface SearchResultRowProps {
  to: string;
  title: string;
  subtitle?: string;
  imageUrl?: string | null;
  icon?: LucideIcon;
  onClick?: () => void;
}

/** A single compact row in the search overlay — full Card components (JobCard, PortfolioCard, ...) are for grid results pages, not a tight preview list. */
export function SearchResultRow({ to, title, subtitle, imageUrl, icon, onClick }: SearchResultRowProps) {
  return (
    <Link
      to={to}
      onClick={onClick}
      data-search-row
      className="flex items-center gap-3 rounded-xl px-2.5 py-2.5 text-left transition-colors duration-150 hover:bg-linen/60 focus-visible:bg-linen/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay"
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
