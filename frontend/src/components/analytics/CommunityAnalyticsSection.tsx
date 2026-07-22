import { Link } from 'react-router-dom';
import { Card } from '@components/ui/Card';
import { Badge } from '@components/ui/Badge';
import { StatCard } from '@components/analytics/StatCard';
import { ActivityLineChart } from '@components/analytics/ActivityLineChart';
import { RankedBarChart } from '@components/analytics/RankedBarChart';
import { InsightList } from '@components/analytics/InsightList';
import { ExportButtons } from '@components/analytics/ExportButtons';
import { ROUTES } from '@constants/routes.constants';
import { analyticsApi } from '@/api/analytics.api';
import type { CommunityAnalytics } from '@/types/analytics.types';

export function CommunityAnalyticsSection({ data }: { data: CommunityAnalytics }) {
  const latestWeek = data.growthByWeek.at(-1);

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <StatCard label="Trending Posts" value={data.trendingPosts.length} />
        <StatCard label="Most Active Designers" value={data.mostActiveDesigners.length} />
        <StatCard label="Community Members" value={latestWeek?.cumulativeUsers ?? 0} />
      </div>

      <Card>
        <h2 className="font-display text-lg text-gold-400">Community Growth</h2>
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

      <Card>
        <h2 className="font-display text-lg text-gold-400">Trending Posts</h2>
        {data.trendingPosts.length === 0 ? (
          <p className="mt-2 text-sm text-ivory-500">Nothing trending yet.</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {data.trendingPosts.map((post) => (
              <li key={post.postId} className="flex items-center justify-between gap-3 text-sm">
                <span className="truncate text-ivory-200">{post.text ?? `A ${post.postType.replace(/_/g, ' ')} post`}</span>
                <Badge tone="gold">{Math.round(post.trendingScore)}</Badge>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card>
        <h2 className="font-display text-lg text-gold-400">Most Active Designers</h2>
        {data.mostActiveDesigners.length === 0 ? (
          <p className="mt-2 text-sm text-ivory-500">No standout activity yet.</p>
        ) : (
          <ul className="mt-3 flex flex-wrap gap-2">
            {data.mostActiveDesigners.map(({ designer }) => (
              <li key={designer.userId || designer.username}>
                {designer.username ? (
                  <Link to={ROUTES.PROFILE_BY_USERNAME(designer.username)}>
                    <Badge tone="neutral">{designer.displayName}</Badge>
                  </Link>
                ) : (
                  <Badge tone="neutral">{designer.displayName}</Badge>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card>
          <h2 className="font-display text-lg text-gold-400">Popular Categories</h2>
          <div className="mt-4">
            <RankedBarChart data={data.popularCategories} />
          </div>
        </Card>
        <Card>
          <h2 className="font-display text-lg text-gold-400">Popular Skills</h2>
          <div className="mt-4">
            <RankedBarChart data={data.popularSkills} />
          </div>
        </Card>
        <Card>
          <h2 className="font-display text-lg text-gold-400">Trending Colors</h2>
          <div className="mt-4">
            <RankedBarChart data={data.trendingColors} />
          </div>
        </Card>
        <Card>
          <h2 className="font-display text-lg text-gold-400">Trending Fabrics</h2>
          <div className="mt-4">
            <RankedBarChart data={data.trendingFabrics} />
          </div>
        </Card>
        <Card>
          <h2 className="font-display text-lg text-gold-400">Trending Styles</h2>
          <div className="mt-4">
            <RankedBarChart data={data.trendingStyles} />
          </div>
        </Card>
        <Card>
          <h2 className="font-display text-lg text-gold-400">Most Used AI Tags</h2>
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
