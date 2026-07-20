import { useEffect, useState } from 'react';
import { recruiterApi } from '@/api/recruiter.api';
import { Card } from '@components/ui/Card';
import { Badge } from '@components/ui/Badge';
import { Spinner } from '@components/ui/Spinner';
import { getApiErrorMessage } from '@utils/apiError';
import { APPLICATION_STATUS_LABELS } from '@/types/job-application.types';
import type { RecruiterDashboard } from '@/types/recruiter.types';

function StatTile({ label, value }: { label: string; value: number }) {
  return (
    <Card className="text-center">
      <p className="font-display text-3xl text-gold-400">{value}</p>
      <p className="mt-1 text-xs text-ivory-500">{label}</p>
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
      <section className="mx-auto max-w-5xl px-4 py-10">
        <Spinner label="Loading dashboard…" />
      </section>
    );
  }

  if (error || !dashboard) {
    return (
      <section className="mx-auto max-w-5xl px-4 py-10">
        <p className="text-sm text-red-400">{error ?? 'Could not load the dashboard.'}</p>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="font-display text-2xl font-semibold text-gold-400">Recruiter Dashboard</h1>

      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatTile label="Open Jobs" value={dashboard.openJobs} />
        <StatTile label="Closed Jobs" value={dashboard.closedJobs} />
        <StatTile label="Draft Jobs" value={dashboard.draftJobs} />
        <StatTile label="Archived Jobs" value={dashboard.archivedJobs} />
        <StatTile label="Total Applicants" value={dashboard.totalApplicants} />
        <StatTile label="Shortlisted" value={dashboard.shortlistedCandidates} />
        <StatTile label="Recommended Designers" value={dashboard.recommendedDesigners} />
      </div>

      <Card className="mt-6">
        <h2 className="font-display text-lg text-ivory-50">Application Pipeline</h2>
        <div className="mt-3 flex flex-wrap gap-3">
          {Object.entries(dashboard.applicationPipeline).map(([stage, count]) => (
            <Badge key={stage} tone="gold">
              {APPLICATION_STATUS_LABELS[stage as keyof typeof APPLICATION_STATUS_LABELS]}: {count}
            </Badge>
          ))}
        </div>
      </Card>

      <Card className="mt-6">
        <h2 className="font-display text-lg text-ivory-50">Recent Activity</h2>
        {dashboard.recentActivity.length === 0 ? (
          <p className="mt-2 text-sm text-ivory-500">No recent applications.</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {dashboard.recentActivity.map((activity) => (
              <li key={activity.applicationId} className="flex items-center justify-between text-sm">
                <span className="text-ivory-200">
                  New application for <span className="text-gold-400">{activity.jobTitle}</span>
                </span>
                <Badge>{APPLICATION_STATUS_LABELS[activity.status]}</Badge>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </section>
  );
}
