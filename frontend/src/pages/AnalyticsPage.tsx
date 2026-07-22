import { useEffect, useState, type ReactNode } from 'react';
import { useAuth } from '@hooks/useAuth';
import { Spinner } from '@components/ui/Spinner';
import { DesignerAnalyticsSection } from '@components/analytics/DesignerAnalyticsSection';
import { RecruiterAnalyticsSection } from '@components/analytics/RecruiterAnalyticsSection';
import { CommunityAnalyticsSection } from '@components/analytics/CommunityAnalyticsSection';
import { analyticsApi } from '@/api/analytics.api';
import { getApiErrorMessage } from '@utils/apiError';
import { cn } from '@utils/cn';
import type { CommunityAnalytics, DesignerAnalytics, RecruiterAnalytics } from '@/types/analytics.types';

type Tab = 'mine' | 'community';

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'rounded-full px-4 py-1.5 text-sm font-medium transition',
        active ? 'bg-gold-500 text-obsidian-950' : 'bg-obsidian-800 text-ivory-300 hover:bg-obsidian-700',
      )}
    >
      {children}
    </button>
  );
}

function LoadingOrError({ isLoading, error }: { isLoading: boolean; error: string | null }) {
  if (isLoading) {
    return <Spinner label="Loading analytics…" />;
  }
  return <p className="text-sm text-red-400">{error}</p>;
}

function useLazyFetch<T>(fetcher: () => Promise<T>, enabled: boolean) {
  const [data, setData] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled || data) return;
    setIsLoading(true);
    setError(null);
    fetcher()
      .then(setData)
      .catch((err: unknown) => setError(getApiErrorMessage(err, 'Could not load analytics.')))
      .finally(() => setIsLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fetch once per tab activation, not on every fetcher identity change
  }, [enabled]);

  return { data, isLoading, error };
}

/**
 * Role-based Analytics dashboard: designers/recruiters see their own
 * dashboard plus the shared platform-wide Community tab. Each tab fetches
 * lazily on first activation and caches for the session — mirrors
 * SearchPage's per-category component pattern rather than fetching every
 * dashboard upfront.
 */
export function AnalyticsPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState<Tab>('mine');
  const isRecruiter = user?.role === 'recruiter';

  const designer = useLazyFetch<DesignerAnalytics>(analyticsApi.getDesignerAnalytics, tab === 'mine' && !isRecruiter);
  const recruiter = useLazyFetch<RecruiterAnalytics>(analyticsApi.getRecruiterAnalytics, tab === 'mine' && isRecruiter);
  const community = useLazyFetch<CommunityAnalytics>(analyticsApi.getCommunityAnalytics, tab === 'community');

  return (
    <section className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="mb-1 font-display text-2xl text-ivory-50">Analytics &amp; Insights</h1>
      <p className="mb-6 text-sm text-ivory-500">
        Your performance, hiring, and community trends — powered by TrendPulse, StyleSense, and TalentMatch data.
      </p>

      <div className="mb-6 flex flex-wrap gap-2">
        <TabButton active={tab === 'mine'} onClick={() => setTab('mine')}>
          {isRecruiter ? 'Recruiter Analytics' : 'Designer Analytics'}
        </TabButton>
        <TabButton active={tab === 'community'} onClick={() => setTab('community')}>
          Community
        </TabButton>
      </div>

      {tab === 'mine' && !isRecruiter && (
        designer.data ? <DesignerAnalyticsSection data={designer.data} /> : <LoadingOrError isLoading={designer.isLoading} error={designer.error} />
      )}
      {tab === 'mine' && isRecruiter && (
        recruiter.data ? <RecruiterAnalyticsSection data={recruiter.data} /> : <LoadingOrError isLoading={recruiter.isLoading} error={recruiter.error} />
      )}
      {tab === 'community' && (
        community.data ? <CommunityAnalyticsSection data={community.data} /> : <LoadingOrError isLoading={community.isLoading} error={community.error} />
      )}
    </section>
  );
}
