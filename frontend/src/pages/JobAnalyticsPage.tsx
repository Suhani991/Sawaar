import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Briefcase, FileText, Target, Users } from 'lucide-react';
import { recruiterApi } from '@/api/recruiter.api';
import { jobApi } from '@/api/job.api';
import { Card } from '@components/ui/Card';
import { StatCard } from '@components/analytics/StatCard';
import { RankedBarChart } from '@components/analytics/RankedBarChart';
import { Avatar, Skeleton, Table } from '@design-system/components';
import type { TableColumn } from '@design-system/components';
import { GridLayout } from '@design-system/layouts';
import { getApiErrorMessage } from '@utils/apiError';
import { APPLICATION_PIPELINE_STAGES, APPLICATION_STATUS_LABELS } from '@/types/job-application.types';
import type { ActiveDesigner, JobAnalytics } from '@/types/recruiter.types';
import type { Job } from '@/types/job.types';

const ACTIVE_DESIGNER_COLUMNS: TableColumn<ActiveDesigner>[] = [
  {
    key: 'designer',
    header: 'Designer',
    render: (entry) => (
      <span className="flex items-center gap-2.5">
        <Avatar src={entry.designer.photoUrl} name={entry.designer.displayName} size="sm" />
        {entry.designer.displayName}
      </span>
    ),
  },
  {
    key: 'applications',
    header: 'Applications',
    render: (entry) => entry.applicationCount,
    className: 'w-32 text-right',
  },
];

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

  const funnelBars = APPLICATION_PIPELINE_STAGES.map((stage) => ({
    term: APPLICATION_STATUS_LABELS[stage],
    count: analytics.hiringFunnel[stage],
  }));
  const topSkillBars = analytics.topSkills.map((entry) => ({ term: entry.skill, count: entry.count }));
  const trendBars = analytics.trendPulseDistribution.map((entry) => ({ term: entry.bucket, count: entry.count }));

  return (
    <section className="mx-auto max-w-4xl px-4 py-8 sm:py-10">
      <p className="text-eyebrow">Recruiter Workspace</p>
      <h1 className="font-display text-3xl text-charcoal">Analytics{job ? ` — ${job.title}` : ''}</h1>

      <div className="mt-8 flex flex-col gap-6">
        <GridLayout columns={4}>
          <StatCard label="Job Views" value={analytics.jobViews} icon={Briefcase} />
          <StatCard label="Applications" value={analytics.applicationCount} icon={FileText} />
          <StatCard label="Avg. Match Score" value={analytics.averageMatchScore ?? '—'} icon={Target} />
          <StatCard label="Active Designers" value={analytics.mostActiveDesigners.length} icon={Users} />
        </GridLayout>

        <Card>
          <h2 className="font-display text-lg text-charcoal">Hiring Funnel</h2>
          <div className="mt-4">
            <RankedBarChart data={funnelBars} />
          </div>
        </Card>

        <Card>
          <h2 className="font-display text-lg text-charcoal">Top Skills</h2>
          <div className="mt-4">
            <RankedBarChart data={topSkillBars} emptyMessage="No skills data yet." />
          </div>
        </Card>

        <div>
          <h2 className="mb-3 font-display text-lg text-charcoal">Most Active Designers</h2>
          <Table
            columns={ACTIVE_DESIGNER_COLUMNS}
            rows={analytics.mostActiveDesigners}
            rowKey={(entry) => entry.designer.userId}
            emptyMessage="No applicant activity yet."
          />
        </div>

        <Card>
          <h2 className="font-display text-lg text-charcoal">TrendPulse Distribution</h2>
          <div className="mt-4">
            <RankedBarChart data={trendBars} />
          </div>
        </Card>
      </div>
    </section>
  );
}
