import { Link } from 'react-router-dom';
import { Sparkles, TrendingUp, Users } from 'lucide-react';
import { Card } from '@components/ui/Card';
import { Badge } from '@components/ui/Badge';
import { StatCard } from '@components/analytics/StatCard';
import { ActivityLineChart } from '@components/analytics/ActivityLineChart';
import { RankedBarChart } from '@components/analytics/RankedBarChart';
import { InsightList } from '@components/analytics/InsightList';
import { ExportButtons } from '@components/analytics/ExportButtons';
import { Avatar, EmptyState, Table } from '@design-system/components';
import type { TableColumn } from '@design-system/components';
import { ROUTES } from '@constants/routes.constants';
import { analyticsApi } from '@/api/analytics.api';
import type { CommunityAnalytics, TrendingPostSummary } from '@/types/analytics.types';

const TRENDING_POST_COLUMNS: TableColumn<TrendingPostSummary>[] = [
  {
    key: 'post',
    header: 'Post',
    render: (post) => (
      <span className="line-clamp-1">{post.text ?? `A ${post.postType.replace(/_/g, ' ')} post`}</span>
    ),
  },
  {
    key: 'score',
    header: 'Trending Score',
    render: (post) => <Badge tone="gold">{Math.round(post.trendingScore)}</Badge>,
    className: 'w-40',
  },
];

export function CommunityAnalyticsSection({ data }: { data: CommunityAnalytics }) {
  const latestWeek = data.growthByWeek.at(-1);

  return (
    <div className="flex flex-col gap-8">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <StatCard label="Trending Posts" value={data.trendingPosts.length} icon={TrendingUp} />
        <StatCard label="Most Active Designers" value={data.mostActiveDesigners.length} icon={Users} />
        <StatCard label="Community Members" value={latestWeek?.cumulativeUsers ?? 0} icon={Sparkles} />
      </div>

      <Card className="animate-fade-in">
        <h2 className="font-display text-lg text-charcoal">Community Growth</h2>
        <div className="mt-4">
          <ActivityLineChart
            data={data.growthByWeek.map((point) => ({
              periodStart: point.periodStart,
              metrics: { cumulativeUsers: point.cumulativeUsers },
            }))}
            series={[{ key: 'cumulativeUsers', name: 'Community Members' }]}
          />
        </div>
      </Card>

      <div>
        <h2 className="mb-3 font-display text-lg text-charcoal">Trending Posts</h2>
        <Table
          columns={TRENDING_POST_COLUMNS}
          rows={data.trendingPosts}
          rowKey={(post) => post.postId}
          emptyMessage="Nothing trending yet."
        />
      </div>

      <Card>
        <h2 className="font-display text-lg text-charcoal">Most Active Designers</h2>
        {data.mostActiveDesigners.length === 0 ? (
          <EmptyState title="No standout activity yet" className="py-8" />
        ) : (
          <div className="mt-4 flex flex-wrap gap-3">
            {data.mostActiveDesigners.map(({ designer }) => {
              const chip = (
                <span className="flex items-center gap-2 rounded-full bg-linen py-1 pl-1 pr-3 transition-colors duration-150 hover:bg-sand">
                  <Avatar src={designer.photoUrl} name={designer.displayName} size="sm" />
                  <span className="text-sm text-charcoal">{designer.displayName}</span>
                </span>
              );
              return (
                <div key={designer.userId || designer.username}>
                  {designer.username ? (
                    <Link to={ROUTES.PROFILE_BY_USERNAME(designer.username)}>{chip}</Link>
                  ) : (
                    chip
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card>
          <h2 className="font-display text-lg text-charcoal">Popular Categories</h2>
          <div className="mt-4">
            <RankedBarChart data={data.popularCategories} />
          </div>
        </Card>
        <Card>
          <h2 className="font-display text-lg text-charcoal">Popular Skills</h2>
          <div className="mt-4">
            <RankedBarChart data={data.popularSkills} />
          </div>
        </Card>
        <Card>
          <h2 className="font-display text-lg text-charcoal">Trending Colors</h2>
          <div className="mt-4">
            <RankedBarChart data={data.trendingColors} />
          </div>
        </Card>
        <Card>
          <h2 className="font-display text-lg text-charcoal">Trending Fabrics</h2>
          <div className="mt-4">
            <RankedBarChart data={data.trendingFabrics} />
          </div>
        </Card>
        <Card>
          <h2 className="font-display text-lg text-charcoal">Trending Styles</h2>
          <div className="mt-4">
            <RankedBarChart data={data.trendingStyles} />
          </div>
        </Card>
        <Card>
          <h2 className="font-display text-lg text-charcoal">Most Used AI Tags</h2>
          <div className="mt-4">
            <RankedBarChart data={data.topAiTags} />
          </div>
        </Card>
      </div>

      <InsightList insights={data.insights} />

      <div className="flex justify-end">
        <ExportButtons onExport={analyticsApi.exportCommunityAnalytics} />
      </div>
    </div>
  );
}
