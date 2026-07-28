import { useEffect, useState } from 'react';
import { useAuth } from '@hooks/useAuth';
import { DesignerAnalyticsSection } from '@components/analytics/DesignerAnalyticsSection';
import { RecruiterAnalyticsSection } from '@components/analytics/RecruiterAnalyticsSection';
import { CommunityAnalyticsSection } from '@components/analytics/CommunityAnalyticsSection';
import { analyticsApi } from '@/api/analytics.api';
import { Skeleton, Tabs } from '@design-system/components';
import { GridLayout } from '@design-system/layouts';
import { getApiErrorMessage } from '@utils/apiError';
import type { CommunityAnalytics, DesignerAnalytics, RecruiterAnalytics } from '@/types/analytics.types';

type Tab = 'mine' | 'community';

function LoadingOrError({ isLoading, error }: { isLoading: boolean; error: string | null }) {
  if (isLoading) {
    return (
      <div className="flex flex-col gap-6">
        <GridLayout columns={4}>
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-2xl" />
          ))}
        </GridLayout>
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }
  return <p className="text-sm text-terracotta">{error}</p>;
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
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <p className="text-eyebrow">Insights</p>
      <h1 className="font-display text-3xl text-charcoal">Analytics &amp; Insights</h1>
      <p className="mt-1 text-sm text-stone">
        Your performance, hiring, and community trends — powered by TrendPulse, StyleSense, and TalentMatch data.
      </p>

      <Tabs
        tabs={[
          { value: 'mine', label: isRecruiter ? 'Recruiter Analytics' : 'Designer Analytics' },
          { value: 'community', label: 'Community' },
        ]}
        value={tab}
        onChange={(value) => setTab(value as Tab)}
        className="mt-6"
      />

      <div className="mt-8">
        {tab === 'mine' &&
          !isRecruiter &&
          (designer.data ? (
            <DesignerAnalyticsSection data={designer.data} />
          ) : (
            <LoadingOrError isLoading={designer.isLoading} error={designer.error} />
          ))}
        {tab === 'mine' &&
          isRecruiter &&
          (recruiter.data ? (
            <RecruiterAnalyticsSection data={recruiter.data} />
          ) : (
            <LoadingOrError isLoading={recruiter.isLoading} error={recruiter.error} />
          ))}
        {tab === 'community' &&
          (community.data ? (
            <CommunityAnalyticsSection data={community.data} />
          ) : (
            <LoadingOrError isLoading={community.isLoading} error={community.error} />
          ))}
      </div>
    </section>
  );
}
