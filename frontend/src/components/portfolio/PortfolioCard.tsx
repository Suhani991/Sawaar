import { Link } from 'react-router-dom';
import { Badge } from '@components/ui/Badge';
import { ROUTES } from '@constants/routes.constants';
import { cn } from '@utils/cn';
import type { PortfolioProject } from '@/types/portfolio.types';

interface PortfolioCardProps {
  project: PortfolioProject;
  /** Highlights the card with a "Featured" tag — reserved for a genuine signal (e.g. the most-appreciated project), never an arbitrary flag. */
  featured?: boolean;
  /** 'portrait' (default) keeps the fixed aspect-[4/5] tile used everywhere today; 'auto' drops the fixed ratio for a masonry grid where images keep their natural height. */
  aspectRatio?: 'portrait' | 'auto';
}

export function PortfolioCard({ project, featured, aspectRatio = 'portrait' }: PortfolioCardProps) {
  return (
    <Link
      to={ROUTES.PORTFOLIO_DETAIL(project.id)}
      className="group surface hover-lift block overflow-hidden rounded-2xl"
    >
      <div
        className={cn(
          'img-zoom relative w-full overflow-hidden bg-sand',
          aspectRatio === 'portrait' ? 'aspect-[4/5]' : 'aspect-auto',
        )}
      >
        {project.thumbnailUrl ? (
          <img
            src={project.thumbnailUrl}
            alt={project.title}
            className={cn('w-full object-cover', aspectRatio === 'portrait' ? 'h-full' : 'h-auto')}
          />
        ) : (
          <div className="flex aspect-[4/5] h-full w-full items-center justify-center text-sm text-stone">
            No media yet
          </div>
        )}
        {featured && (
          <Badge tone="gold" className="absolute left-3 top-3">
            Featured
          </Badge>
        )}
        {project.visibility !== 'public' && (
          <Badge tone="neutral" className="absolute right-3 top-3 capitalize">
            {project.visibility}
          </Badge>
        )}
      </div>
      <div className="p-4">
        <p className="truncate font-display text-lg text-charcoal">{project.title}</p>
        <p className="text-xs text-stone">{project.category}</p>
      </div>
    </Link>
  );
}
