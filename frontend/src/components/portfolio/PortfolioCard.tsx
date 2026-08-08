import { Link } from 'react-router-dom';
import { Eye, Heart, MessageCircle } from 'lucide-react';
import { Badge } from '@components/ui/Badge';
import { Icon } from '@design-system/components';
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

function StatItem({ icon, count }: { icon: typeof Heart; count: number }) {
  return (
    <span className="inline-flex items-center gap-1">
      <Icon icon={icon} size="xs" />
      {count}
    </span>
  );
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
      <div className="flex flex-col gap-3 p-4">
        <div>
          <p className="truncate font-display text-lg text-charcoal">{project.title}</p>
          <p className="text-xs text-stone">{project.category}</p>
        </div>

        {project.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {project.tags.slice(0, 3).map((tag) => (
              <Badge key={tag} tone="neutral" className="text-[11px]">
                {tag}
              </Badge>
            ))}
          </div>
        )}

        <div className="hairline" />

        <div className="flex items-center gap-4 text-xs text-stone">
          <StatItem icon={Heart} count={project.likesCount} />
          <StatItem icon={MessageCircle} count={project.commentsCount} />
          <StatItem icon={Eye} count={project.viewsCount} />
        </div>
      </div>
    </Link>
  );
}
