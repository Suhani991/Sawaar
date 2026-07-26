import { useEffect, useState } from 'react';
import { recruiterApi } from '@/api/recruiter.api';
import { Card } from '@components/ui/Card';
import { Badge } from '@components/ui/Badge';
import { EmptyState, Skeleton } from '@design-system/components';
import { GridLayout } from '@design-system/layouts';
import { getApiErrorMessage } from '@utils/apiError';
import { APPLICATION_STATUS_LABELS } from '@/types/job-application.types';
import type { RecruiterDashboard } from '@/types/recruiter.types';

function StatTile({ label, value }: { label: string; value: number }) {
  return (
    <Card className="hover-lift text-center">
      <p className="font-display text-3xl text-clay">{value}</p>
      <p className="mt-1 text-xs text-stone">{label}</p>
    </Card>
  );
}

export function RecruiterDashboardPage() {
  const [dashboard, setDashboard] = useState<RecruiterDashboard | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    recruiterApi
      .getDashboard()
      .then(setDashboard)
      .catch((err: unknown) => setError(getApiErrorMessage(err, 'Could not load the dashboard.')))
      .finally(() => setIsLoading(false));
  }, []);

  if (isLoading) {
    return (
      <section className="mx-auto max-w-5xl px-4 py-8 sm:py-10">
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

  if (error || !dashboard) {
    return (
      <section className="mx-auto max-w-5xl px-4 py-8 sm:py-10">
        <p className="text-sm text-terracotta">{error ?? 'Could not load the dashboard.'}</p>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-5xl px-4 py-8 sm:py-10">
      <p className="text-eyebrow">Recruiter Workspace</p>
      <h1 className="font-display text-3xl text-charcoal">Dashboard</h1>

      <div className="mt-8">
        <GridLayout columns={4}>
          <StatTile label="Open Jobs" value={dashboard.openJobs} />
          <StatTile label="Closed Jobs" value={dashboard.closedJobs} />
          <StatTile label="Draft Jobs" value={dashboard.draftJobs} />
          <StatTile label="Archived Jobs" value={dashboard.archivedJobs} />
          <StatTile label="Total Applicants" value={dashboard.totalApplicants} />
          <StatTile label="Shortlisted" value={dashboard.shortlistedCandidates} />
          <StatTile label="Recommended Designers" value={dashboard.recommendedDesigners} />
        </GridLayout>
      </div>

      <Card className="mt-6">
        <h2 className="font-display text-lg text-charcoal">Application Pipeline</h2>
        <div className="mt-4 flex flex-wrap gap-3">
          {Object.entries(dashboard.applicationPipeline).map(([stage, count]) => (
            <div key={stage} className="surface-sunken flex items-center gap-2 rounded-full px-3 py-1.5">
              <span className="text-sm text-charcoal">
                {APPLICATION_STATUS_LABELS[stage as keyof typeof APPLICATION_STATUS_LABELS]}
              </span>
              <Badge tone={stage === 'interview_scheduled' ? 'gold' : 'neutral'}>{count}</Badge>
            </div>
          ))}
        </div>
      </Card>

      <Card className="mt-6">
        <h2 className="font-display text-lg text-charcoal">Hiring Activity</h2>
        {dashboard.recentActivity.length === 0 ? (
          <EmptyState title="No recent activity" description="New applications will appear here as designers apply." />
        ) : (
          <ol className="mt-4 flex flex-col gap-4 border-l border-beige pl-4">
            {dashboard.recentActivity.map((activity) => (
              <li key={activity.applicationId} className="relative">
                <span className="absolute -left-[1.1rem] top-1 h-2 w-2 rounded-full bg-clay" aria-hidden="true" />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm text-charcoal">
                    New application for <span className="font-medium text-clay">{activity.jobTitle}</span>
                  </span>
                  <Badge tone={activity.status === 'interview_scheduled' ? 'gold' : 'neutral'}>
                    {APPLICATION_STATUS_LABELS[activity.status]}
                  </Badge>
                </div>
                <p className="mt-0.5 text-xs text-stone">{new Date(activity.createdAt).toLocaleDateString()}</p>
              </li>
            ))}
          </ol>
        )}
      </Card>
    </section>
  );
}
