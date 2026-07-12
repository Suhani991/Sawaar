import { PortfolioCard } from '@components/portfolio/PortfolioCard';
import type { PortfolioProject } from '@/types/portfolio.types';

interface PortfolioGridProps {
  projects: PortfolioProject[];
  emptyMessage?: string;
}

export function PortfolioGrid({ projects, emptyMessage = 'No projects yet.' }: PortfolioGridProps) {
  if (projects.length === 0) {
    return <p className="py-12 text-center text-sm text-ivory-500">{emptyMessage}</p>;
  }

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {projects.map((project) => (
        <PortfolioCard key={project.id} project={project} />
      ))}
    </div>
  );
}
