import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { portfolioApi } from '@/api/portfolio.api';
import { PortfolioCard } from '@components/portfolio/PortfolioCard';
import { Icon, Skeleton } from '@design-system/components';
import { GridLayout, SectionWrapper } from '@design-system/layouts';
import { ROUTES } from '@constants/routes.constants';
import type { PortfolioProject } from '@/types/portfolio.types';

interface FeaturedWorkSectionProps {
  /** The profile's own username (public) or omitted to load the signed-in designer's own projects. */
  username?: string;
}

/**
 * A compact "Featured Work" strip on the profile page — the same
 * `portfolioApi`/`PortfolioCard` the Portfolio pages already use, just
 * capped to a few projects, so a recruiter scanning a profile doesn't have
 * to leave the page to see a sample of the work behind it.
 */
export function FeaturedWorkSection({ username }: FeaturedWorkSectionProps) {
  const [projects, setProjects] = useState<PortfolioProject[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    const fetchProjects = username
      ? portfolioApi.listPublicProjects({ ownerUsername: username, limit: 4 })
      : portfolioApi.listMyProjects({ limit: 4 });
    fetchProjects
      .then((result) => {
        if (!cancelled) setProjects(result.items);
      })
      .catch(() => {
        if (!cancelled) setProjects([]);
      });
    return () => {
      cancelled = true;
    };
  }, [username]);

  if (projects !== null && projects.length === 0) return null;

  const portfolioHref = username ? ROUTES.PORTFOLIO_BY_USERNAME(username) : ROUTES.PORTFOLIO_MY;

  return (
    <SectionWrapper
      title="Featured Work"
      action={
        <Link
          to={portfolioHref}
          className="inline-flex items-center gap-1 text-sm font-medium text-clay hover:underline"
        >
          View Full Portfolio <Icon icon={ArrowRight} size="xs" />
        </Link>
      }
    >
      {projects === null ? (
        <GridLayout columns={4}>
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="aspect-[4/5] w-full rounded-2xl" />
          ))}
        </GridLayout>
      ) : (
        <GridLayout columns={4}>
          {projects.map((project) => (
            <PortfolioCard key={project.id} project={project} />
          ))}
        </GridLayout>
      )}
    </SectionWrapper>
  );
}
