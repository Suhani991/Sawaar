import { Link } from 'react-router-dom';
import { Badge } from '@components/ui/Badge';
import { ROUTES } from '@constants/routes.constants';
import type { PortfolioProject } from '@/types/portfolio.types';

interface PortfolioCardProps {
  project: PortfolioProject;
}

export function PortfolioCard({ project }: PortfolioCardProps) {
  return (
    <Link
      to={ROUTES.PORTFOLIO_DETAIL(project.id)}
      className="group glass-panel block overflow-hidden rounded-2xl transition-colors hover:border-gold-400/40"
    >
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-obsidian-700">
        {project.thumbnailUrl ? (
          <img
            src={project.thumbnailUrl}
            alt={project.title}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-ivory-600">
            No media yet
          </div>
        )}
        {project.visibility !== 'public' && (
          <Badge tone="neutral" className="absolute right-3 top-3 capitalize">
            {project.visibility}
          </Badge>
        )}
      </div>
      <div className="p-4">
        <p className="truncate font-medium text-ivory-50">{project.title}</p>
        <p className="text-xs text-ivory-500">{project.category}</p>
      </div>
    </Link>
  );
}
