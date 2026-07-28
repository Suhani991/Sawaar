import { useEffect, useState } from 'react';
import { Cpu, MessageCircle, Sparkles, Target, TrendingUp } from 'lucide-react';
import { Card } from '@components/ui/Card';
import { Badge } from '@components/ui/Badge';
import { StatCard } from '@components/analytics/StatCard';
import { EmptyState, Skeleton } from '@design-system/components';
import { GridLayout } from '@design-system/layouts';
import { adminApi } from '@/api/admin.api';
import { getApiErrorMessage } from '@utils/apiError';
import type { AiMonitoring } from '@/types/admin.types';

export function AdminAiMonitoringPage() {
  const [data, setData] = useState<AiMonitoring | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    adminApi
      .getAiMonitoring()
      .then(setData)
      .catch((err: unknown) => setError(getApiErrorMessage(err, 'Could not load AI monitoring data.')))
      .finally(() => setIsLoading(false));
  }, []);

  if (isLoading) {
    return (
      <div className="flex flex-col gap-6">
        <GridLayout columns={4}>
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-2xl" />
          ))}
        </GridLayout>
        <Skeleton className="h-40 w-full rounded-2xl" />
      </div>
    );
  }

  if (error || !data) {
    return <p className="text-sm text-terracotta">{error ?? 'Could not load AI monitoring data.'}</p>;
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-eyebrow">Operations</p>
        <h1 className="font-display text-3xl text-charcoal">AI Monitoring</h1>
      </div>

      <Card>
        <h2 className="font-display text-lg text-charcoal">StyleSense Queue</h2>
        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <StatCard label="Total Analyses" value={data.styleSense.total} icon={Cpu} />
          <StatCard label="Pending" value={data.styleSense.pending} />
          <StatCard label="Completed" value={data.styleSense.completed} />
          <StatCard label="Failed" value={data.styleSense.failed} />
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="TrendPulse — Portfolios Scored" value={data.trendPulse.totalScored} icon={TrendingUp} />
        <StatCard label="TalentMatch — Recommendations" value={data.talentMatch.totalRecommendations} icon={Target} />
        <StatCard label="Style Mentor — Turns" value={data.styleMentor.totalTurns} icon={MessageCircle} />
      </div>

      <Card>
        <h2 className="font-display text-lg text-charcoal">Failed AI Requests</h2>
        {data.recentFailures.length === 0 ? (
          <EmptyState icon={Sparkles} title="No failed requests recently" className="py-8" />
        ) : (
          <ul className="mt-3 flex flex-col divide-y divide-beige">
            {data.recentFailures.map((failure) => (
              <li key={failure.id} className="flex items-center justify-between gap-3 py-2 text-sm first:pt-0 last:pb-0">
                <div>
                  <p className="text-charcoal">{failure.errorMessage ?? 'Unknown error'}</p>
                  <p className="text-xs text-stone">
                    media {failure.mediaId} · retried {failure.retryCount}×
                  </p>
                </div>
                <Badge tone="danger">{new Date(failure.updatedAt).toLocaleString()}</Badge>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
