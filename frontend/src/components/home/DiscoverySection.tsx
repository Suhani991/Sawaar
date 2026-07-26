import { Link } from 'react-router-dom';
import { Avatar, PortfolioCard, Skeleton } from '@design-system/components';
import { GridLayout, SectionWrapper } from '@design-system/layouts';
import { ROUTES } from '@constants/routes.constants';
import type { Collaboration } from '@/types/collaboration.types';
import type { PortfolioProject } from '@/types/portfolio.types';
import type { PublicProfile } from '@/types/profile.types';

interface DiscoverySectionProps {
  isLoading: boolean;
  trendingPortfolios: PortfolioProject[];
  recommendedDesigners: PublicProfile[];
  recommendedCollaborations: Collaboration[];
}

/**
 * The "curated editorial content" rail — trending work, recommended people,
 * and featured collaborations, all sourced from the single `useDiscovery()`
 * hook (already built for exactly this). Each row only renders when it has
 * real data; there's no separate "Community Highlights" API, so that brief
 * section is folded into this one honestly-sourced discovery rail rather
 * than padded out with placeholder content.
 */
export function DiscoverySection({
  isLoading,
  trendingPortfolios,
  recommendedDesigners,
  recommendedCollaborations,
}: DiscoverySectionProps) {
  if (isLoading) {
    return (
      <div className="flex flex-col gap-8">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="aspect-[4/5] w-full rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  const hasAny = trendingPortfolios.length > 0 || recommendedDesigners.length > 0 || recommendedCollaborations.length > 0;
  if (!hasAny) return null;

  return (
    <div className="flex flex-col gap-4">
      {trendingPortfolios.length > 0 && (
        <SectionWrapper eyebrow="Discovery" title="Trending Now">
          <GridLayout columns={4}>
            {trendingPortfolios.slice(0, 4).map((project) => (
              <PortfolioCard
                key={project.id}
                href={ROUTES.PORTFOLIO_DETAIL(project.id)}
                imageUrl={project.thumbnailUrl}
                title={project.title}
                category={project.category}
              />
            ))}
          </GridLayout>
        </SectionWrapper>
      )}

      {recommendedDesigners.length > 0 && (
        <SectionWrapper title="Recommended Designers">
          <GridLayout columns={4} gap="compact">
            {recommendedDesigners.slice(0, 4).map((designer) => (
              <Link
                key={designer.username}
                to={ROUTES.PROFILE_BY_USERNAME(designer.username)}
                className="surface hover-lift flex flex-col items-center gap-2 rounded-2xl p-5 text-center"
              >
                <Avatar src={designer.photoUrl} name={designer.displayName} size="lg" />
                <p className="truncate text-sm font-medium text-charcoal">{designer.displayName}</p>
                {designer.headline && <p className="truncate text-xs text-stone">{designer.headline}</p>}
              </Link>
            ))}
          </GridLayout>
        </SectionWrapper>
      )}

      {recommendedCollaborations.length > 0 && (
        <SectionWrapper title="Featured Collaborations">
          <GridLayout columns={3} gap="compact">
            {recommendedCollaborations.slice(0, 3).map((collab) => (
              <Link
                key={collab.id}
                to={ROUTES.COLLABORATION_DETAIL(collab.id)}
                className="surface hover-lift flex flex-col gap-2 rounded-2xl p-5"
              >
                <p className="font-display text-lg text-charcoal">{collab.title}</p>
                <p className="text-xs text-stone">{collab.category}</p>
                <p className="mt-1 text-xs text-stone">
                  {collab.membersCount}/{collab.maxTeamSize} collaborators
                </p>
              </Link>
            ))}
          </GridLayout>
        </SectionWrapper>
      )}
    </div>
  );
}
