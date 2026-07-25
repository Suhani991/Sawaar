import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { cn } from '@design-system/utilities';

interface PortfolioCardProps {
  href: string;
  imageUrl?: string | null;
  title: string;
  category?: string;
  badge?: ReactNode;
  className?: string;
}

/**
 * A generic, data-in portfolio tile — large rounded-2xl imagery, serif
 * title, quiet category caption. Distinct from
 * `@components/portfolio/PortfolioCard`, which is wired to the real
 * `PortfolioProject` type/routes; this one takes plain props so any future
 * "luxury exhibition" grid (portfolio, saved items, discovery) can reuse it.
 */
export function PortfolioCard({ href, imageUrl, title, category, badge, className }: PortfolioCardProps) {
  return (
    <Link to={href} className={cn('group surface hover-lift block overflow-hidden rounded-2xl', className)}>
      <div className="img-zoom relative aspect-[4/5] w-full bg-sand">
        {imageUrl ? (
          <img src={imageUrl} alt={title} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-sm text-stone">No media yet</div>
        )}
        {badge && <div className="absolute right-3 top-3">{badge}</div>}
      </div>
      <div className="p-4">
        <p className="truncate font-display text-lg text-charcoal">{title}</p>
        {category && <p className="text-xs text-stone">{category}</p>}
      </div>
    </Link>
  );
}
