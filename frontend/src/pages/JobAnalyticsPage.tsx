import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { recruiterApi } from '@/api/recruiter.api';
import { jobApi } from '@/api/job.api';
import { Card } from '@components/ui/Card';
import { Badge } from '@components/ui/Badge';
import { Spinner } from '@components/ui/Spinner';
import { getApiErrorMessage } from '@utils/apiError';
import { APPLICATION_STATUS_LABELS } from '@/types/job-application.types';
import type { JobAnalytics } from '@/types/recruiter.types';
import type { Job } from '@/types/job.types';

export function JobAnalyticsPage() {
  const { jobId } = useParams<{ jobId: string }>();
  const [job, setJob] = useState<Job | null>(null);
  const [analytics, setAnalytics] = useState<JobAnalytics | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!jobId) return;
    Promise.all([jobApi.getJob(jobId), recruiterApi.getJobAnalytics(jobId)])
      .then(([jobResult, analyticsResult]) => {
        setJob(jobResult);
        setAnalytics(analyticsResult);
      })
      .catch((err: unknown) => setError(getApiErrorMessage(err, 'Could not load analytics.')))
      .finally(() => setIsLoading(false));
  }, [jobId]);

  if (isLoading) {
    return (
      <section className="mx-auto max-w-4xl px-4 py-10">
        <Spinner label="Loading analytics…" />
      </section>
    );
  }

  if (error || !analytics) {
    return (
      <section className="mx-auto max-w-4xl px-4 py-10">
        <p className="text-sm text-red-400">{error ?? 'Could not load analytics.'}</p>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="font-display text-2xl font-semibold text-gold-400">
        Analytics{job ? ` — ${job.title}` : ''}
      </h1>

      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Card className="text-center">
          <p className="font-display text-3xl text-gold-400">{analytics.jobViews}</p>
          <p className="mt-1 text-xs text-ivory-500">Job Views</p>
        </Card>
        <Card className="text-center">
          <p className="font-display text-3xl text-gold-400">{analytics.applicationCount}</p>
          <p className="mt-1 text-xs text-ivory-500">Applications</p>
        </Card>
        <Card className="text-center">
          <p className="font-display text-3xl text-gold-400">{analytics.averageMatchScore ?? '—'}</p>
          <p className="mt-1 text-xs text-ivory-500">Avg. Match Score</p>
        </Card>
        <Card className="text-center">
          <p className="font-display text-3xl text-gold-400">{analytics.mostActiveDesigners.length}</p>
          <p className="mt-1 text-xs text-ivory-500">Active Designers</p>
        </Card>
      </div>

      <Card className="mt-6">
        <h2 className="font-display text-lg text-ivory-50">Hiring Funnel</h2>
        <div className="mt-3 flex flex-wrap gap-3">
          {Object.entries(analytics.hiringFunnel).map(([stage, count]) => (
            <Badge key={stage} tone="gold">
              {APPLICATION_STATUS_LABELS[stage as keyof typeof APPLICATION_STATUS_LABELS]}: {count}
            </Badge>
          ))}
        </div>
      </Card>

      <Card className="mt-6">
        <h2 className="font-display text-lg text-ivory-50">Top Skills</h2>
        <div className="mt-3 flex flex-wrap gap-3">
          {analytics.topSkills.length === 0 ? (
            <p className="text-sm text-ivory-500">No skills data yet.</p>
          ) : (
            analytics.topSkills.map((entry) => (
              <Badge key={entry.skill}>
                {entry.skill} ({entry.count})
              </Badge>
            ))
          )}
        </div>
      </Card>

      <Card className="mt-6">
        <h2 className="font-display text-lg text-ivory-50">Most Active Designers</h2>
        {analytics.mostActiveDesigners.length === 0 ? (
          <p className="mt-2 text-sm text-ivory-500">No applicant activity yet.</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {analytics.mostActiveDesigners.map((entry) => (
              <li key={entry.designer.userId} className="flex items-center justify-between text-sm">
                <span className="text-ivory-200">{entry.designer.displayName}</span>
                <span className="text-ivory-500">{entry.applicationCount} application(s)</span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card className="mt-6">
        <h2 className="font-display text-lg text-ivory-50">TrendPulse Distribution</h2>
        <div className="mt-3 flex flex-wrap gap-3">
          {analytics.trendPulseDistribution.map((bucket) => (
            <Badge key={bucket.bucket} tone="neutral">
              {bucket.bucket}: {bucket.count}
            </Badge>
          ))}
        </div>
      </Card>
    </section>
  );
}
