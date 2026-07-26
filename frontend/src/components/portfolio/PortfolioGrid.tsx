import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { PortfolioCard } from '@components/portfolio/PortfolioCard';
import { EmptyState } from '@design-system/components';
import { cn } from '@utils/cn';
import type { PortfolioProject } from '@/types/portfolio.types';

interface PortfolioGridProps {
  projects: PortfolioProject[];
  emptyMessage?: string;
  /** Only shown alongside the empty state — e.g. a "New Project" CTA on one's own portfolio, omitted on someone else's. */
  emptyAction?: ReactNode;
}

/** The single project with a real appreciation signal — never an arbitrary/fabricated flag (see PortfolioCard). */
function findFeaturedId(projects: PortfolioProject[]): string | null {
  const mostLiked = projects.reduce((best, project) => (project.likesCount > best.likesCount ? project : best), projects[0]);
  return mostLiked && mostLiked.likesCount > 0 ? mostLiked.id : null;
}

/**
 * A premium, image-first gallery: a CSS-columns masonry (portrait cards keep
 * their aspect ratio; the grid itself lets column heights vary, unlike the
 * previous uniform grid) plus a client-derived category filter — "Collection
 * grouping" without a new API, since `category` is already on every project.
 */
export function PortfolioGrid({ projects, emptyMessage = 'No projects yet.', emptyAction }: PortfolioGridProps) {
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  const categories = useMemo(() => Array.from(new Set(projects.map((p) => p.category))).sort(), [projects]);
  const featuredId = useMemo(() => findFeaturedId(projects), [projects]);
  const visibleProjects = activeCategory ? projects.filter((p) => p.category === activeCategory) : projects;

  if (projects.length === 0) {
    return <EmptyState title={emptyMessage} action={emptyAction} />;
  }

  return (
    <div className="flex flex-col gap-6">
      {categories.length > 1 && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveCategory(null)}
            className={cn(
              'rounded-full px-3 py-1.5 text-sm font-medium transition-colors duration-150',
              activeCategory === null ? 'bg-charcoal text-ivory' : 'bg-sand text-stone hover:text-charcoal',
            )}
          >
            All Work
          </button>
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setActiveCategory(category)}
              className={cn(
                'rounded-full px-3 py-1.5 text-sm font-medium transition-colors duration-150',
                activeCategory === category ? 'bg-charcoal text-ivory' : 'bg-sand text-stone hover:text-charcoal',
              )}
            >
              {category}
            </button>
          ))}
        </div>
      )}

      <div className="columns-2 gap-4 sm:columns-3 lg:columns-4 [&>*]:mb-4 [&>*]:break-inside-avoid">
        {visibleProjects.map((project) => (
          <PortfolioCard key={project.id} project={project} featured={project.id === featuredId} aspectRatio="auto" />
        ))}
      </div>
    </div>
  );
}
