import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDiscovery } from '@hooks/useDiscovery';
import { useAuth } from '@hooks/useAuth';
import { searchApi } from '@/api/search.api';
import { ProfileCard } from '@components/profile/ProfileCard';
import { PortfolioCard } from '@components/portfolio/PortfolioCard';
import { JobCard } from '@components/jobs/JobCard';
import { CollaborationCard } from '@components/collaborations/CollaborationCard';
import { Spinner } from '@components/ui/Spinner';
import { ROUTES } from '@constants/routes.constants';
import type { SearchHistoryEntry } from '@/types/search.types';

function SectionHeader({ title }: { title: string }) {
  return <h2 className="mb-3 font-display text-lg text-ivory-50">{title}</h2>;
}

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
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
      {searches.length > 0 && (
        <section>
          <SectionHeader title="Recently searched" />
          <div className="flex flex-wrap gap-2">
            {searches.map((entry) => (
              <Link
                key={entry.id}
                to={`${ROUTES.SEARCH}?q=${encodeURIComponent(entry.query ?? '')}`}
                className="rounded-full bg-obsidian-800 px-3 py-1 text-xs text-ivory-300 hover:bg-obsidian-700"
              >
                {entry.query}
              </Link>
            ))}
          </div>
        </section>
      )}
      {viewed.length > 0 && (
        <section>
          <SectionHeader title="Recently viewed" />
          <ul className="space-y-1 text-xs text-ivory-400">
            {viewed.map((entry) => (
              <li key={entry.id} className="capitalize">
                {entry.entityType?.replace('_', ' ')}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

export function DiscoverPage() {
  const { isAuthenticated } = useAuth();
  const { recommendedDesigners, recommendedJobs, recommendedCollaborations, trendingPortfolios, isLoading } = useDiscovery();

  return (
    <section className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="mb-1 font-display text-2xl text-ivory-50">Discover</h1>
      <p className="mb-8 text-sm text-ivory-500">Recommended for you, and what's trending across SAWAAR.</p>

      {isLoading ? (
        <Spinner label="Loading discovery…" />
      ) : (
        <div className="space-y-10">
          {isAuthenticated && <RecentActivity />}

          {isAuthenticated && recommendedDesigners.length > 0 && (
            <section>
              <SectionHeader title="Recommended designers" />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {recommendedDesigners.map((d) => (
                  <ProfileCard key={d.userId} profile={d} />
                ))}
              </div>
            </section>
          )}

          {trendingPortfolios.length > 0 && (
            <section>
              <SectionHeader title="Trending portfolios" />
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                {trendingPortfolios.map((p) => (
                  <PortfolioCard key={p.id} project={p} />
                ))}
              </div>
            </section>
          )}

          {isAuthenticated && recommendedJobs.length > 0 && (
            <section>
              <SectionHeader title="Recommended jobs" />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {recommendedJobs.map((rec) => (
                  <JobCard key={rec.job.id} job={rec.job} />
                ))}
              </div>
            </section>
          )}

          {isAuthenticated && recommendedCollaborations.length > 0 && (
            <section>
              <SectionHeader title="Recommended collaborations" />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {recommendedCollaborations.map((c) => (
                  <CollaborationCard key={c.id} collaboration={c} />
                ))}
              </div>
            </section>
          )}

          {!isAuthenticated && trendingPortfolios.length === 0 && (
            <p className="text-sm text-ivory-500">Nothing to discover yet.</p>
          )}
        </div>
      )}
    </section>
  );
}
