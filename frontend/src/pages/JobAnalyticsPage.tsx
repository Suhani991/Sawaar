import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { recruiterApi } from '@/api/recruiter.api';
import { jobApi } from '@/api/job.api';
import { Card } from '@components/ui/Card';
import { Badge } from '@components/ui/Badge';
import { Skeleton } from '@design-system/components';
import { GridLayout } from '@design-system/layouts';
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
      <section className="mx-auto max-w-4xl px-4 py-8 sm:py-10">
        <div className="flex flex-col gap-6">
          <GridLayout columns={4}>
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-24 w-full rounded-2xl" />
            ))}
          </GridLayout>
          <Skeleton className="h-32 w-full rounded-2xl" />
        </div>
      </section>
    );
  }

  if (error || !analytics) {
    return (
      <section className="mx-auto max-w-4xl px-4 py-8 sm:py-10">
        <p className="text-sm text-terracotta">{error ?? 'Could not load analytics.'}</p>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-4xl px-4 py-8 sm:py-10">
      <p className="text-eyebrow">Recruiter Workspace</p>
      <h1 className="font-display text-3xl text-charcoal">Analytics{job ? ` — ${job.title}` : ''}</h1>

      <div className="mt-8">
        <GridLayout columns={4}>
          <Card className="hover-lift text-center">
            <p className="font-display text-3xl text-clay">{analytics.jobViews}</p>
            <p className="mt-1 text-xs text-stone">Job Views</p>
          </Card>
          <Card className="hover-lift text-center">
            <p className="font-display text-3xl text-clay">{analytics.applicationCount}</p>
            <p className="mt-1 text-xs text-stone">Applications</p>
          </Card>
          <Card className="hover-lift text-center">
            <p className="font-display text-3xl text-clay">{analytics.averageMatchScore ?? '—'}</p>
            <p className="mt-1 text-xs text-stone">Avg. Match Score</p>
          </Card>
          <Card className="hover-lift text-center">
            <p className="font-display text-3xl text-clay">{analytics.mostActiveDesigners.length}</p>
            <p className="mt-1 text-xs text-stone">Active Designers</p>
          </Card>
        </GridLayout>
      </div>

      <Card className="mt-6">
        <h2 className="font-display text-lg text-charcoal">Hiring Funnel</h2>
        <div className="mt-3 flex flex-wrap gap-3">
          {Object.entries(analytics.hiringFunnel).map(([stage, count]) => (
            <Badge key={stage} tone="gold">
              {APPLICATION_STATUS_LABELS[stage as keyof typeof APPLICATION_STATUS_LABELS]}: {count}
            </Badge>
          ))}
        </div>
      </Card>

      <Card className="mt-6">
        <h2 className="font-display text-lg text-charcoal">Top Skills</h2>
        <div className="mt-3 flex flex-wrap gap-3">
          {analytics.topSkills.length === 0 ? (
            <p className="text-sm text-stone">No skills data yet.</p>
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
        <h2 className="font-display text-lg text-charcoal">Most Active Designers</h2>
        {analytics.mostActiveDesigners.length === 0 ? (
          <p className="mt-2 text-sm text-stone">No applicant activity yet.</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {analytics.mostActiveDesigners.map((entry) => (
              <li key={entry.designer.userId} className="flex items-center justify-between text-sm">
                <span className="text-charcoal">{entry.designer.displayName}</span>
                <span className="text-stone">{entry.applicationCount} application(s)</span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card className="mt-6">
        <h2 className="font-display text-lg text-charcoal">TrendPulse Distribution</h2>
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
