import { useEffect, useState } from 'react';
import { Card } from '@components/ui/Card';
import { Badge } from '@components/ui/Badge';
import { Spinner } from '@components/ui/Spinner';
import { StatCard } from '@components/analytics/StatCard';
import { adminApi } from '@/api/admin.api';
import { getApiErrorMessage } from '@utils/apiError';
import type { AdminDashboard } from '@/types/admin.types';

export function AdminDashboardPage() {
  const [dashboard, setDashboard] = useState<AdminDashboard | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    adminApi
      .getDashboard()
      .then(setDashboard)
      .catch((err: unknown) => setError(getApiErrorMessage(err, 'Could not load the admin dashboard.')))
      .finally(() => setIsLoading(false));
  }, []);

  if (isLoading) {
    return <Spinner label="Loading dashboard…" />;
  }

  if (error || !dashboard) {
    return <p className="text-sm text-red-400">{error ?? 'Could not load the admin dashboard.'}</p>;
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-2xl text-ivory-50">Platform Overview</h1>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        <StatCard label="Total Users" value={dashboard.totalUsers} />
        <StatCard label="Active Designers" value={dashboard.activeDesigners} />
        <StatCard label="Active Recruiters" value={dashboard.activeRecruiters} />
        <StatCard label="Daily Active Users" value={dashboard.dailyActiveUsers} />
        <StatCard label="Total Jobs" value={dashboard.totalJobs} />
        <StatCard label="Open Jobs" value={dashboard.openJobs} />
        <StatCard label="Applications" value={dashboard.applications} />
        <StatCard label="Community Posts" value={dashboard.communityPosts} />
        <StatCard label="Portfolio Uploads" value={dashboard.portfolioUploads} />
        <StatCard label="Collaborations" value={dashboard.collaborations} />
        <StatCard label="Messages" value={dashboard.messages} />
        <StatCard label="Notifications" value={dashboard.notifications} />
        <StatCard label="AI Analyses" value={dashboard.aiAnalyses} />
        <StatCard
          label="Weekly Growth"
          value={`${dashboard.weeklyGrowth.newUsersThisWeek} new`}
          deltaPct={dashboard.weeklyGrowth.growthPct}
        />
      </div>

      <Card>
        <h2 className="font-display text-lg text-gold-400">Platform Health</h2>
        <div className="mt-4 flex flex-wrap gap-4">
          <Badge tone={dashboard.platformHealth.databaseConnected ? 'success' : 'danger'}>
            Database: {dashboard.platformHealth.databaseState}
          </Badge>
          <Badge tone={dashboard.platformHealth.maintenanceMode ? 'danger' : 'success'}>
            {dashboard.platformHealth.maintenanceMode ? 'Maintenance Mode ON' : 'Maintenance Mode OFF'}
          </Badge>
          <Badge tone={dashboard.platformHealth.aiFailureRate > 10 ? 'danger' : 'neutral'}>
            AI Failure Rate: {dashboard.platformHealth.aiFailureRate}%
          </Badge>
          <Badge tone={dashboard.platformHealth.openReports > 0 ? 'danger' : 'success'}>
            Open Reports: {dashboard.platformHealth.openReports}
          </Badge>
        </div>
      </Card>
    </div>
  );
}
