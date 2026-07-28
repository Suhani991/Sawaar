import { useEffect, useState } from 'react';
import {
  Activity,
  Bell,
  Briefcase,
  Cpu,
  Database,
  FileText,
  FlagTriangleRight,
  Handshake,
  Image,
  ListChecks,
  MessageCircle,
  Newspaper,
  PenTool,
  Sparkles,
  TrendingUp,
  Unlock,
  Users,
  Wrench,
} from 'lucide-react';
import { Card } from '@components/ui/Card';
import { Badge } from '@components/ui/Badge';
import { StatCard } from '@components/analytics/StatCard';
import { Icon, Skeleton } from '@design-system/components';
import { GridLayout } from '@design-system/layouts';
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
    return (
      <div className="flex flex-col gap-6">
        <GridLayout columns={4}>
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-2xl" />
          ))}
        </GridLayout>
        <Skeleton className="h-28 w-full rounded-2xl" />
      </div>
    );
  }

  if (error || !dashboard) {
    return <p className="text-sm text-terracotta">{error ?? 'Could not load the admin dashboard.'}</p>;
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-eyebrow">Operations</p>
        <h1 className="font-display text-3xl text-charcoal">Platform Overview</h1>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        <StatCard label="Total Users" value={dashboard.totalUsers} icon={Users} />
        <StatCard label="Active Designers" value={dashboard.activeDesigners} icon={PenTool} />
        <StatCard label="Active Recruiters" value={dashboard.activeRecruiters} icon={Briefcase} />
        <StatCard label="Daily Active Users" value={dashboard.dailyActiveUsers} icon={Activity} />
        <StatCard label="Total Jobs" value={dashboard.totalJobs} icon={ListChecks} />
        <StatCard label="Open Jobs" value={dashboard.openJobs} icon={Unlock} />
        <StatCard label="Applications" value={dashboard.applications} icon={FileText} />
        <StatCard label="Community Posts" value={dashboard.communityPosts} icon={Newspaper} />
        <StatCard label="Portfolio Uploads" value={dashboard.portfolioUploads} icon={Image} />
        <StatCard label="Collaborations" value={dashboard.collaborations} icon={Handshake} />
        <StatCard label="Messages" value={dashboard.messages} icon={MessageCircle} />
        <StatCard label="Notifications" value={dashboard.notifications} icon={Bell} />
        <StatCard label="AI Analyses" value={dashboard.aiAnalyses} icon={Sparkles} />
        <StatCard
          label="Weekly Growth"
          value={`${dashboard.weeklyGrowth.newUsersThisWeek} new`}
          deltaPct={dashboard.weeklyGrowth.growthPct}
          icon={TrendingUp}
        />
      </div>

      <Card>
        <h2 className="font-display text-lg text-charcoal">Platform Health</h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sand text-clay">
              <Icon icon={Database} size="sm" />
            </span>
            <Badge tone={dashboard.platformHealth.databaseConnected ? 'success' : 'danger'}>
              Database: {dashboard.platformHealth.databaseState}
            </Badge>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sand text-clay">
              <Icon icon={Wrench} size="sm" />
            </span>
            <Badge tone={dashboard.platformHealth.maintenanceMode ? 'danger' : 'success'}>
              {dashboard.platformHealth.maintenanceMode ? 'Maintenance Mode ON' : 'Maintenance Mode OFF'}
            </Badge>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sand text-clay">
              <Icon icon={Cpu} size="sm" />
            </span>
            <Badge tone={dashboard.platformHealth.aiFailureRate > 10 ? 'danger' : 'neutral'}>
              AI Failure Rate: {dashboard.platformHealth.aiFailureRate}%
            </Badge>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sand text-clay">
              <Icon icon={FlagTriangleRight} size="sm" />
            </span>
            <Badge tone={dashboard.platformHealth.openReports > 0 ? 'danger' : 'success'}>
              Open Reports: {dashboard.platformHealth.openReports}
            </Badge>
          </div>
        </div>
      </Card>
    </div>
  );
}
