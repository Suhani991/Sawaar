import { useState } from 'react';
import { Briefcase, FileText, Lock, Target } from 'lucide-react';
import { Card } from '@components/ui/Card';
import { StatCard } from '@components/analytics/StatCard';
import { ProgressRing } from '@components/analytics/ProgressRing';
import { ActivityLineChart } from '@components/analytics/ActivityLineChart';
import { RankedBarChart } from '@components/analytics/RankedBarChart';
import { InsightList } from '@components/analytics/InsightList';
import { ExportButtons } from '@components/analytics/ExportButtons';
import { PeriodToggle, type ActivityPeriod } from '@components/analytics/PeriodToggle';
import { analyticsApi } from '@/api/analytics.api';
import { APPLICATION_PIPELINE_STAGES, APPLICATION_STATUS_LABELS } from '@/types/job-application.types';
import type { RecruiterAnalytics } from '@/types/analytics.types';

export function RecruiterAnalyticsSection({ data }: { data: RecruiterAnalytics }) {
  const [period, setPeriod] = useState<ActivityPeriod>('week');
  const activity = period === 'week' ? data.weeklyActivity : data.monthlyActivity;

  // The hiring funnel is stage-ordered (applied → rejected), so it renders as
  // ranked bars in pipeline order rather than sorted by count — order carries
  // meaning here (ordinal), unlike topSkills/topCategories (nominal).
  const funnelBars = APPLICATION_PIPELINE_STAGES.map((stage) => ({
    term: APPLICATION_STATUS_LABELS[stage],
    count: data.hiringFunnel[stage],
  }));

  return (
    <div className="flex flex-col gap-8">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard label="Open Jobs" value={data.kpis.openJobs} icon={Briefcase} />
        <StatCard label="Closed Jobs" value={data.kpis.closedJobs} icon={Lock} />
        <StatCard label="Applications Received" value={data.kpis.applicationsReceived} icon={FileText} />
        <StatCard label="Avg Match Score" value={data.kpis.avgMatchScore} icon={Target} />
      </div>

      <Card className="animate-fade-in">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-lg text-charcoal">Hiring Timeline</h2>
          <PeriodToggle value={period} onChange={setPeriod} />
        </div>
        <div className="mt-4">
          <ActivityLineChart
            data={activity}
            series={[
              { key: 'applicationsReceived', name: 'Applications' },
              { key: 'shortlisted', name: 'Shortlisted' },
              { key: 'offered', name: 'Offered' },
              { key: 'accepted', name: 'Accepted' },
            ]}
          />
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card>
          <h2 className="font-display text-lg text-charcoal">Hiring Funnel</h2>
          <div className="mt-4">
            <RankedBarChart data={funnelBars} />
          </div>
        </Card>

        <Card>
          <h2 className="font-display text-lg text-charcoal">Conversion Rates</h2>
          <div className="mt-4 flex flex-wrap justify-around gap-4">
            <ProgressRing value={data.kpis.interviewRate} label="Interview Rate" />
            <ProgressRing value={data.kpis.offerRate} label="Offer Rate" />
            <ProgressRing value={data.kpis.acceptanceRate} label="Acceptance Rate" />
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card>
          <h2 className="font-display text-lg text-charcoal">Most Requested Skills</h2>
          <div className="mt-4">
            <RankedBarChart data={data.topSkills} />
          </div>
        </Card>

        <Card>
          <h2 className="font-display text-lg text-charcoal">Most Requested Fashion Categories</h2>
          <div className="mt-4">
            <RankedBarChart data={data.topCategories} />
          </div>
        </Card>
      </div>

      <Card>
        <h2 className="font-display text-lg text-charcoal">Most Searched Skills</h2>
        <div className="mt-4">
          <RankedBarChart data={data.mostSearchedSkills} />
        </div>
      </Card>

      <InsightList insights={data.insights} />

      <div className="flex justify-end">
        <ExportButtons onExport={analyticsApi.exportRecruiterAnalytics} />
      </div>
    </div>
  );
}
