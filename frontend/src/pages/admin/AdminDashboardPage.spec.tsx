import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AdminDashboardPage } from '@pages/admin/AdminDashboardPage';
import { adminApi } from '@/api/admin.api';
import type { AdminDashboard } from '@/types/admin.types';

vi.mock('@/api/admin.api', () => ({
  adminApi: {
    getDashboard: vi.fn(),
  },
}));

const dashboard: AdminDashboard = {
  totalUsers: 100,
  activeDesigners: 60,
  activeRecruiters: 40,
  totalJobs: 20,
  openJobs: 15,
  applications: 200,
  communityPosts: 300,
  portfolioUploads: 150,
  collaborations: 10,
  messages: 1000,
  notifications: 500,
  aiAnalyses: 80,
  dailyActiveUsers: 12,
  weeklyGrowth: { newUsersThisWeek: 20, newUsersLastWeek: 10, growthPct: 100 },
  platformHealth: {
    databaseConnected: true,
    databaseState: 'connected',
    maintenanceMode: false,
    aiFailureRate: 5,
    openReports: 3,
  },
};

beforeEach(() => {
  vi.mocked(adminApi.getDashboard).mockResolvedValue(dashboard);
});

describe('AdminDashboardPage', () => {
  it('renders every KPI widget from the dashboard payload', async () => {
    render(<AdminDashboardPage />);

    expect(await screen.findByText('100')).toBeInTheDocument();
    expect(screen.getByText('Total Users')).toBeInTheDocument();
    expect(screen.getByText('Active Designers')).toBeInTheDocument();
    expect(screen.getByText('Database: connected')).toBeInTheDocument();
    expect(screen.getByText('Maintenance Mode OFF')).toBeInTheDocument();
    expect(screen.getByText('AI Failure Rate: 5%')).toBeInTheDocument();
  });

  it('shows an error message when the dashboard fails to load', async () => {
    vi.mocked(adminApi.getDashboard).mockRejectedValue(new Error('network down'));
    render(<AdminDashboardPage />);

    expect(await screen.findByText('Could not load the admin dashboard.')).toBeInTheDocument();
  });
});
