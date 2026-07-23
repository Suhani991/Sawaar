import { useEffect, useState } from 'react';
import { Card } from '@components/ui/Card';
import { Badge } from '@components/ui/Badge';
import { Spinner } from '@components/ui/Spinner';
import { StatCard } from '@components/analytics/StatCard';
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
    return <Spinner label="Loading AI monitoring…" />;
  }

  if (error || !data) {
    return <p className="text-sm text-red-400">{error ?? 'Could not load AI monitoring data.'}</p>;
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-2xl text-ivory-50">AI Monitoring</h1>

      <Card>
        <h2 className="font-display text-lg text-gold-400">StyleSense Queue</h2>
        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <StatCard label="Total Analyses" value={data.styleSense.total} />
          <StatCard label="Pending" value={data.styleSense.pending} />
          <StatCard label="Completed" value={data.styleSense.completed} />
          <StatCard label="Failed" value={data.styleSense.failed} />
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="TrendPulse — Portfolios Scored" value={data.trendPulse.totalScored} />
        <StatCard label="TalentMatch — Recommendations" value={data.talentMatch.totalRecommendations} />
        <StatCard label="Style Mentor — Turns" value={data.styleMentor.totalTurns} />
      </div>

      <Card>
        <h2 className="font-display text-lg text-gold-400">Failed AI Requests</h2>
        {data.recentFailures.length === 0 ? (
          <p className="mt-2 text-sm text-ivory-500">No failed requests recently.</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {data.recentFailures.map((failure) => (
              <li key={failure.id} className="flex items-center justify-between gap-3 border-t border-obsidian-700 pt-2 text-sm">
                <div>
                  <p className="text-ivory-200">{failure.errorMessage ?? 'Unknown error'}</p>
                  <p className="text-xs text-ivory-600">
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
