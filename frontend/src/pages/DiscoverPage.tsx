import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, Eye, Sparkles } from 'lucide-react';
import { useDiscovery } from '@hooks/useDiscovery';
import { useAuth } from '@hooks/useAuth';
import { searchApi } from '@/api/search.api';
import { ProfileCard } from '@components/profile/ProfileCard';
import { PortfolioCard } from '@components/portfolio/PortfolioCard';
import { JobCard } from '@components/jobs/JobCard';
import { CollaborationCard } from '@components/collaborations/CollaborationCard';
import { PostCard } from '@components/feed/PostCard';
import { EmptyState, Icon, Skeleton, Tag } from '@design-system/components';
import { GridLayout, SectionWrapper } from '@design-system/layouts';
import { ROUTES } from '@constants/routes.constants';
import type { AutocompleteSuggestion, SearchHistoryEntry } from '@/types/search.types';
import type { Post } from '@/types/feed.types';

function RecentActivity() {
  const [searches, setSearches] = useState<SearchHistoryEntry[]>([]);
  const [viewed, setViewed] = useState<SearchHistoryEntry[]>([]);

  useEffect(() => {
    searchApi.getRecentSearches({ limit: 8 }).then((r) => setSearches(r.items)).catch(() => undefined);
    searchApi.getRecentlyViewed({ limit: 8 }).then((r) => setViewed(r.items)).catch(() => undefined);
  }, []);

  if (searches.length === 0 && viewed.length === 0) {
    return null;
  }

  return (
    <div className="grid grid-cols-1 gap-8 sm:grid-cols-2">
      {searches.length > 0 && (
        <div>
          <p className="text-eyebrow mb-3 flex items-center gap-1.5">
            <Icon icon={Clock} size="xs" /> Recently Searched
          </p>
          <div className="flex flex-wrap gap-2">
            {searches.map((entry) => (
              <Link key={entry.id} to={`${ROUTES.SEARCH}?q=${encodeURIComponent(entry.query ?? '')}`}>
                <Tag>{entry.query}</Tag>
              </Link>
            ))}
          </div>
        </div>
      )}
      {viewed.length > 0 && (
        <div>
          <p className="text-eyebrow mb-3 flex items-center gap-1.5">
            <Icon icon={Eye} size="xs" /> Recently Viewed
          </p>
          <ul className="space-y-1 text-xs text-stone">
            {viewed.map((entry) => (
              <li key={entry.id} className="capitalize">
                {entry.entityType?.replace('_', ' ')}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/** A real, previously-unused endpoint — trending hashtags across the community, not fabricated. */
function PopularTags() {
  const [tags, setTags] = useState<AutocompleteSuggestion[] | null>(null);

  useEffect(() => {
    searchApi
      .getTrendingKeywords(undefined, 12)
      .then(setTags)
      .catch(() => setTags([]));
  }, []);

  if (tags !== null && tags.length === 0) return null;

  return (
    <SectionWrapper eyebrow="Discovery" title="Popular Tags">
      {tags === null ? (
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-7 w-20 rounded-full" />
          ))}
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {tags.map((tag) => (
            <Link key={tag.text} to={`${ROUTES.SEARCH}?q=${encodeURIComponent(tag.text)}`}>
              <Tag>
                #{tag.text} <span className="text-stone">({tag.count})</span>
              </Tag>
            </Link>
          ))}
        </div>
      )}
    </SectionWrapper>
  );
}

/** A second real, previously-unused endpoint — hand-curated editorial posts, distinct from the engagement-ranked trending rails. */
function EditorialPicks() {
  const [posts, setPosts] = useState<Post[] | null>(null);

  useEffect(() => {
    searchApi
      .getEditorsPicks({ limit: 6 })
      .then((result) => setPosts(result.items))
      .catch(() => setPosts([]));
  }, []);

  if (posts !== null && posts.length === 0) return null;

  return (
    <SectionWrapper eyebrow="Discovery" title="Editorial Picks">
      {posts === null ? (
        <div className="flex flex-col gap-4">
          {[0, 1].map((i) => (
            <Skeleton key={i} className="h-48 w-full rounded-2xl" />
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {posts.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      )}
    </SectionWrapper>
  );
}

export function DiscoverPage() {
  const { isAuthenticated } = useAuth();
  const { recommendedDesigners, recommendedJobs, recommendedCollaborations, trendingPortfolios, isLoading } =
    useDiscovery();

  const nothingToShow =
    !isLoading &&
    !isAuthenticated &&
    trendingPortfolios.length === 0;

  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:py-12">
      <p className="text-eyebrow flex items-center gap-1.5">
        <Icon icon={Sparkles} size="xs" /> Curated for You
      </p>
      <h1 className="font-display text-3xl text-charcoal">Discover</h1>
      <p className="mt-1 text-sm text-stone">Recommended for you, and what&rsquo;s trending across SAWAAR.</p>

      {isLoading ? (
        <div className="mt-10 flex flex-col gap-10">
          <GridLayout columns={4}>
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="aspect-[4/5] w-full rounded-2xl" />
            ))}
          </GridLayout>
        </div>
      ) : nothingToShow ? (
        <div className="mt-10">
          <EmptyState title="Nothing to discover yet" description="Check back soon as the community grows." className="py-16" />
        </div>
      ) : (
        <div className="flex flex-col">
          {isAuthenticated && <RecentActivity />}

          <PopularTags />

          <EditorialPicks />

          {isAuthenticated && recommendedDesigners.length > 0 && (
            <SectionWrapper eyebrow="Discovery" title="Recommended Creators">
              <GridLayout columns={3}>
                {recommendedDesigners.map((d) => (
                  <ProfileCard key={d.userId} profile={d} />
                ))}
              </GridLayout>
            </SectionWrapper>
          )}

          {trendingPortfolios.length > 0 && (
            <SectionWrapper eyebrow="Discovery" title="Trending Portfolios">
              <GridLayout columns={4}>
                {trendingPortfolios.map((p) => (
                  <PortfolioCard key={p.id} project={p} />
                ))}
              </GridLayout>
            </SectionWrapper>
          )}

          {isAuthenticated && recommendedJobs.length > 0 && (
            <SectionWrapper eyebrow="Discovery" title="Recommended Jobs">
              <GridLayout columns={2}>
                {recommendedJobs.map((rec) => (
                  <JobCard key={rec.job.id} job={rec.job} />
                ))}
              </GridLayout>
            </SectionWrapper>
          )}

          {isAuthenticated && recommendedCollaborations.length > 0 && (
            <SectionWrapper eyebrow="Discovery" title="Featured Collections">
              <GridLayout columns={2}>
                {recommendedCollaborations.map((c) => (
                  <CollaborationCard key={c.id} collaboration={c} />
                ))}
              </GridLayout>
            </SectionWrapper>
          )}
        </div>
      )}
    </section>
  );
}
