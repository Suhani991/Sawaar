import { describe, it, expect, vi } from 'vitest';
import { AdminDashboardService } from '@services/admin/admin-dashboard.service';
import {
  createMockUserRepo,
  createMockJobRepo,
  createMockJobApplicationRepo,
  createMockPostRepo,
  createMockProjectRepo,
  createMockCollaborationRepo,
  createMockMessageRepo,
  createMockNotificationRepo,
  createMockAiAnalysisRepo,
  createMockConfigurationRepo,
  createMockReportRepo,
  makeConfiguration,
} from '@services/admin/test-mocks';

function buildService(overrides: Partial<Record<string, unknown>> = {}) {
  return new AdminDashboardService(
    (overrides.userRepo as never) ?? createMockUserRepo(),
    (overrides.jobRepo as never) ?? createMockJobRepo(),
    (overrides.jobApplicationRepo as never) ?? createMockJobApplicationRepo(),
    (overrides.postRepo as never) ?? createMockPostRepo(),
    (overrides.portfolioProjectRepo as never) ?? createMockProjectRepo(),
    (overrides.collaborationRepo as never) ?? createMockCollaborationRepo(),
    (overrides.messageRepo as never) ?? createMockMessageRepo(),
    (overrides.notificationRepo as never) ?? createMockNotificationRepo(),
    (overrides.aiAnalysisRepo as never) ?? createMockAiAnalysisRepo(),
    (overrides.configRepo as never) ?? createMockConfigurationRepo(),
    (overrides.reportRepo as never) ?? createMockReportRepo(),
  );
}

describe('AdminDashboardService.getDashboard', () => {
  it('assembles every widget from its respective repository', async () => {
    const userRepo = createMockUserRepo({
      count: vi.fn().mockResolvedValue(100),
      countActiveSince: vi.fn().mockResolvedValue(12),
      countCreatedBetween: vi.fn().mockResolvedValue(5),
    });
    const jobRepo = createMockJobRepo({ count: vi.fn().mockResolvedValue(40) });
    const jobApplicationRepo = createMockJobApplicationRepo({ countAll: vi.fn().mockResolvedValue(200) });
    const postRepo = createMockPostRepo({ countAll: vi.fn().mockResolvedValue(300) });
    const portfolioProjectRepo = createMockProjectRepo({ countAll: vi.fn().mockResolvedValue(150) });
    const collaborationRepo = createMockCollaborationRepo({ countAll: vi.fn().mockResolvedValue(20) });
    const messageRepo = createMockMessageRepo({ countAll: vi.fn().mockResolvedValue(1000) });
    const notificationRepo = createMockNotificationRepo({ countAll: vi.fn().mockResolvedValue(500) });
    const aiAnalysisRepo = createMockAiAnalysisRepo({
      countByStatus: vi.fn().mockResolvedValue(0).mockResolvedValueOnce(80).mockResolvedValueOnce(8),
    });
    const configRepo = createMockConfigurationRepo({
      find: vi.fn().mockResolvedValue(makeConfiguration({ maintenanceMode: true })),
    });
    const reportRepo = createMockReportRepo({ countByStatus: vi.fn().mockResolvedValue(7) });

    const service = buildService({
      userRepo,
      jobRepo,
      jobApplicationRepo,
      postRepo,
      portfolioProjectRepo,
      collaborationRepo,
      messageRepo,
      notificationRepo,
      aiAnalysisRepo,
      configRepo,
      reportRepo,
    });

    const dashboard = await service.getDashboard();

    expect(dashboard.totalUsers).toBe(100);
    expect(dashboard.dailyActiveUsers).toBe(12);
    expect(dashboard.totalJobs).toBe(40);
    expect(dashboard.applications).toBe(200);
    expect(dashboard.communityPosts).toBe(300);
    expect(dashboard.portfolioUploads).toBe(150);
    expect(dashboard.collaborations).toBe(20);
    expect(dashboard.messages).toBe(1000);
    expect(dashboard.notifications).toBe(500);
    expect(dashboard.aiAnalyses).toBe(80);
    expect(dashboard.platformHealth.maintenanceMode).toBe(true);
    expect(dashboard.platformHealth.aiFailureRate).toBe(10);
    expect(dashboard.platformHealth.openReports).toBe(7);
  });

  it('reports 0% AI failure rate when there are no analyses yet', async () => {
    const aiAnalysisRepo = createMockAiAnalysisRepo({ countByStatus: vi.fn().mockResolvedValue(0) });
    const service = buildService({ aiAnalysisRepo });

    const dashboard = await service.getDashboard();

    expect(dashboard.platformHealth.aiFailureRate).toBe(0);
  });

  it('computes weekly growth as a percentage change between the two trailing weeks', async () => {
    const userRepo = createMockUserRepo({
      countCreatedBetween: vi.fn().mockResolvedValueOnce(20).mockResolvedValueOnce(10),
    });
    const service = buildService({ userRepo });

    const dashboard = await service.getDashboard();

    expect(dashboard.weeklyGrowth).toMatchObject({ newUsersThisWeek: 20, newUsersLastWeek: 10, growthPct: 100 });
  });
});
