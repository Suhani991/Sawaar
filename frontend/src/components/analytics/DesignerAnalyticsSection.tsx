import { useState } from 'react';
import { Bookmark, Briefcase, Eye, Heart, Image, MessageCircle, Share2, Users } from 'lucide-react';
import { Card } from '@components/ui/Card';
import { StatCard } from '@components/analytics/StatCard';
import { ProgressRing } from '@components/analytics/ProgressRing';
import { ActivityLineChart } from '@components/analytics/ActivityLineChart';
import { RankedBarChart } from '@components/analytics/RankedBarChart';
import { InsightList } from '@components/analytics/InsightList';
import { ExportButtons } from '@components/analytics/ExportButtons';
import { PeriodToggle, type ActivityPeriod } from '@components/analytics/PeriodToggle';
import { analyticsApi } from '@/api/analytics.api';
import type { DesignerAnalytics } from '@/types/analytics.types';

export function DesignerAnalyticsSection({ data }: { data: DesignerAnalytics }) {
  const [period, setPeriod] = useState<ActivityPeriod>('week');
  const activity = period === 'week' ? data.weeklyActivity : data.monthlyActivity;
  const latestTrend = data.aiInsights.trendPulseScoreHistory.at(-1);

  return (
    <div className="flex flex-col gap-8">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard
          label="Profile Views"
          value={data.kpis.profileViews}
          deltaPct={data.growth.profileViewsGrowthPct}
          icon={Eye}
        />
        <StatCard
          label="Portfolio Views"
          value={data.kpis.portfolioViews}
          deltaPct={data.growth.portfolioViewsGrowthPct}
          icon={Image}
        />
        <StatCard
          label="Followers"
          value={data.kpis.followersCount}
          deltaPct={data.growth.followersGrowthPct}
          icon={Users}
        />
        <StatCard label="Recruiter Visits" value={data.kpis.recruiterProfileVisits} icon={Briefcase} />
        <StatCard label="Likes" value={data.kpis.likes} icon={Heart} />
        <StatCard label="Comments" value={data.kpis.comments} icon={MessageCircle} />
        <StatCard label="Shares" value={data.kpis.shares} icon={Share2} />
        <StatCard label="Bookmarks" value={data.kpis.bookmarks} icon={Bookmark} />
      </div>

      <Card className="animate-fade-in">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-lg text-charcoal">Activity Over Time</h2>
          <PeriodToggle value={period} onChange={setPeriod} />
        </div>
        <div className="mt-4">
          <ActivityLineChart
            data={activity}
            series={[
              { key: 'totalPortfolioViews', name: 'Portfolio Views' },
              { key: 'totalLikes', name: 'Likes' },
              { key: 'totalComments', name: 'Comments' },
              { key: 'totalBookmarks', name: 'Bookmarks' },
            ]}
          />
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card>
          <h2 className="font-display text-lg text-charcoal">Career &amp; Collaboration</h2>
          <div className="mt-4 flex flex-wrap justify-around gap-4">
            <ProgressRing value={data.kpis.engagementRate} label="Engagement Rate" />
            <ProgressRing value={data.aiInsights.talentMatchSuccessRate} label="TalentMatch Success" />
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 text-center text-sm">
            <div>
              <p className="font-display text-xl text-clay">{data.kpis.jobApplications}</p>
              <p className="text-xs text-stone">Job Applications</p>
            </div>
            <div>
              <p className="font-display text-xl text-clay">{data.kpis.acceptedCollaborations}</p>
              <p className="text-xs text-stone">Accepted Collaborations</p>
            </div>
          </div>
        </Card>

        <Card>
          <h2 className="font-display text-lg text-charcoal">Portfolio Categories</h2>
          <div className="mt-4">
            <RankedBarChart data={data.aiInsights.styleSenseCategoryDistribution} />
          </div>
        </Card>
      </div>

      {data.aiInsights.trendPulseScoreHistory.length > 0 && (
        <Card>
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg text-charcoal">TrendPulse Score History</h2>
            {latestTrend && <p className="font-display text-2xl font-semibold text-clay">{latestTrend.score}</p>}
          </div>
          <div className="mt-4">
            <ActivityLineChart
              data={data.aiInsights.trendPulseScoreHistory.map((row) => ({
                periodStart: row.computedAt,
                metrics: { score: row.score },
              }))}
              series={[{ key: 'score', name: 'TrendPulse Score' }]}
            />
          </div>
        </Card>
      )}

      <InsightList insights={data.insights} />

      <div className="flex justify-end">
        <ExportButtons onExport={analyticsApi.exportDesignerAnalytics} />
      </div>
    </div>
  );
}
