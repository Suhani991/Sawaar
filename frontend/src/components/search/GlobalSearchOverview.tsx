import { useEffect, useState } from 'react';
import { searchApi } from '@/api/search.api';
import { ProfileCard } from '@components/profile/ProfileCard';
import { PortfolioCard } from '@components/portfolio/PortfolioCard';
import { JobCard } from '@components/jobs/JobCard';
import { CollaborationCard } from '@components/collaborations/CollaborationCard';
import { PostCard } from '@components/feed/PostCard';
import { Spinner } from '@components/ui/Spinner';
import { getApiErrorMessage } from '@utils/apiError';
import type { GlobalSearchResult, SearchCategory } from '@/types/search.types';

interface GlobalSearchOverviewProps {
  q: string;
  onSeeAll: (category: SearchCategory) => void;
}

function SectionHeader({ title, onSeeAll }: { title: string; onSeeAll: () => void }) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h2 className="font-display text-lg text-ivory-50">{title}</h2>
      <button type="button" onClick={onSeeAll} className="text-xs text-gold-400 hover:text-gold-300">
        See all →
      </button>
    </div>
  );
}

export function GlobalSearchOverview({ q, onSeeAll }: GlobalSearchOverviewProps) {
  const [result, setResult] = useState<GlobalSearchResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!q.trim()) {
      setResult(null);
      return;
    }
    setIsLoading(true);
    setError(null);
    searchApi
      .globalSearch(q)
      .then(setResult)
      .catch((err: unknown) => setError(getApiErrorMessage(err, 'Could not search.')))
      .finally(() => setIsLoading(false));
  }, [q]);

  if (!q.trim()) {
    return <p className="text-sm text-ivory-500">Type something above to search across SAWAAR.</p>;
  }
  if (isLoading) {
    return <Spinner label="Searching…" />;
  }
  if (error) {
    return <p className="text-sm text-red-400">{error}</p>;
  }
  if (!result) {
    return null;
  }

  const nothingFound =
    result.designers.length === 0 &&
    result.portfolios.length === 0 &&
    result.jobs.length === 0 &&
    result.posts.length === 0 &&
    result.collaborations.length === 0;

  return (
    <div className="space-y-10">
      {result.matchedTerms.length > 0 && (
        <p className="text-xs text-ivory-500">
          Matched: {result.matchedTerms.map((m) => `${m.term} (${m.field})`).join(', ')}
        </p>
      )}

      {nothingFound && <p className="text-sm text-ivory-500">No results across any category.</p>}

      {result.designers.length > 0 && (
        <section>
          <SectionHeader title="Designers" onSeeAll={() => onSeeAll('designers')} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {result.designers.map((d) => (
              <ProfileCard key={d.userId} profile={d} />
            ))}
          </div>
        </section>
      )}

      {result.portfolios.length > 0 && (
        <section>
          <SectionHeader title="Portfolios" onSeeAll={() => onSeeAll('portfolios')} />
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {result.portfolios.map((p) => (
              <PortfolioCard key={p.id} project={p} />
            ))}
          </div>
        </section>
      )}

      {result.jobs.length > 0 && (
        <section>
          <SectionHeader title="Jobs" onSeeAll={() => onSeeAll('jobs')} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {result.jobs.map((j) => (
              <JobCard key={j.id} job={j} />
            ))}
          </div>
        </section>
      )}

      {result.collaborations.length > 0 && (
        <section>
          <SectionHeader title="Collaborations" onSeeAll={() => onSeeAll('collaborations')} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {result.collaborations.map((c) => (
              <CollaborationCard key={c.id} collaboration={c} />
            ))}
          </div>
        </section>
      )}

      {result.posts.length > 0 && (
        <section>
          <SectionHeader title="Feed posts" onSeeAll={() => onSeeAll('posts')} />
          <div className="space-y-4">
            {result.posts.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
