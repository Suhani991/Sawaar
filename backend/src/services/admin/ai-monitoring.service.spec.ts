import { describe, it, expect, vi } from 'vitest';
import { Types } from 'mongoose';
import { AiMonitoringService } from '@services/admin/ai-monitoring.service';
import {
  createMockAiAnalysisRepo,
  createMockTrendScoreRepo,
  createMockJobRecommendationRepo,
  createMockMentorHistoryRepo,
} from '@services/admin/test-mocks';
import type { AIImageAnalysisDocument } from '@models/ai-image-analysis.model';

describe('AiMonitoringService.getOverview', () => {
  it('assembles StyleSense queue depth, feature volumes, and recent failures', async () => {
    const failedRow = {
      id: 'analysis-1',
      mediaId: new Types.ObjectId(),
      ownerId: new Types.ObjectId(),
      errorMessage: 'Gemini timeout',
      retryCount: 2,
      updatedAt: new Date(),
    } as unknown as AIImageAnalysisDocument;

    const aiAnalysisRepo = createMockAiAnalysisRepo({
      countByStatus: vi
        .fn()
        .mockResolvedValueOnce(100) // total
        .mockResolvedValueOnce(10) // pending
        .mockResolvedValueOnce(85) // completed
        .mockResolvedValueOnce(5), // failed
      listRecentByStatus: vi.fn().mockResolvedValue([failedRow]),
    });
    const trendScoreRepo = createMockTrendScoreRepo({ countAll: vi.fn().mockResolvedValue(40) });
    const jobRecommendationRepo = createMockJobRecommendationRepo({ countAll: vi.fn().mockResolvedValue(60) });
    const mentorHistoryRepo = createMockMentorHistoryRepo({ countAll: vi.fn().mockResolvedValue(300) });

    const service = new AiMonitoringService(aiAnalysisRepo, trendScoreRepo, jobRecommendationRepo, mentorHistoryRepo);

    const overview = await service.getOverview();

    expect(overview.styleSense).toEqual({ total: 100, pending: 10, completed: 85, failed: 5 });
    expect(overview.trendPulse).toEqual({ totalScored: 40 });
    expect(overview.talentMatch).toEqual({ totalRecommendations: 60 });
    expect(overview.styleMentor).toEqual({ totalTurns: 300 });
    expect(overview.recentFailures[0]).toMatchObject({ id: 'analysis-1', errorMessage: 'Gemini timeout', retryCount: 2 });
    expect(aiAnalysisRepo.listRecentByStatus).toHaveBeenCalledWith('failed', 20);
  });
});
