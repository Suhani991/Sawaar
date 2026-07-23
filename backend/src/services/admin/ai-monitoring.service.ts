import type { AIImageAnalysisDocument } from '@models/ai-image-analysis.model';
import type { IAIAnalysisRepository } from '@interfaces/ai-analysis-repository.interface';
import type { ITrendScoreRepository } from '@interfaces/trend-score-repository.interface';
import type { IJobRecommendationRepository } from '@interfaces/job-recommendation-repository.interface';
import type { IMentorHistoryRepository } from '@interfaces/mentor-repository.interface';
import { aiAnalysisRepository } from '@repositories/ai-image-analysis.repository';
import { trendScoreRepository } from '@repositories/trend-score.repository';
import { jobRecommendationRepository } from '@repositories/job-recommendation.repository';
import { mentorHistoryRepository } from '@repositories/mentor.repository';

const RECENT_FAILURES_LIMIT = 20;

export interface FailedAnalysisDto {
  id: string;
  mediaId: string;
  ownerId: string;
  errorMessage: string | null;
  retryCount: number;
  updatedAt: Date;
}

export interface AiMonitoringDto {
  styleSense: { total: number; pending: number; completed: number; failed: number };
  trendPulse: { totalScored: number };
  talentMatch: { totalRecommendations: number };
  styleMentor: { totalTurns: number };
  recentFailures: FailedAnalysisDto[];
}

function toFailedDto(row: AIImageAnalysisDocument): FailedAnalysisDto {
  return {
    id: row.id as string,
    mediaId: row.mediaId.toString(),
    ownerId: row.ownerId.toString(),
    errorMessage: row.errorMessage,
    retryCount: row.retryCount,
    updatedAt: row.updatedAt,
  };
}

/**
 * Read-only observability over every AI feature. StyleSense
 * (`AIImageAnalysis`) is the only feature with a persisted
 * pending/completed/failed lifecycle — see this module's design note in the
 * architecture explanation — so it's the only one with a real "queue" view;
 * TrendPulse/TalentMatch/Style Mentor are synchronous request/response
 * features reported as volume (how much has been generated), not a queue.
 */
export class AiMonitoringService {
  constructor(
    private readonly aiAnalysisRepo: IAIAnalysisRepository = aiAnalysisRepository,
    private readonly trendScoreRepo: ITrendScoreRepository = trendScoreRepository,
    private readonly jobRecommendationRepo: IJobRecommendationRepository = jobRecommendationRepository,
    private readonly mentorHistoryRepo: IMentorHistoryRepository = mentorHistoryRepository,
  ) {}

  async getOverview(): Promise<AiMonitoringDto> {
    const [total, pending, completed, failed, totalScored, totalRecommendations, totalTurns, recentFailures] =
      await Promise.all([
        this.aiAnalysisRepo.countByStatus(),
        this.aiAnalysisRepo.countByStatus('pending'),
        this.aiAnalysisRepo.countByStatus('completed'),
        this.aiAnalysisRepo.countByStatus('failed'),
        this.trendScoreRepo.countAll(),
        this.jobRecommendationRepo.countAll(),
        this.mentorHistoryRepo.countAll(),
        this.aiAnalysisRepo.listRecentByStatus('failed', RECENT_FAILURES_LIMIT),
      ]);

    return {
      styleSense: { total, pending, completed, failed },
      trendPulse: { totalScored },
      talentMatch: { totalRecommendations },
      styleMentor: { totalTurns },
      recentFailures: recentFailures.map(toFailedDto),
    };
  }
}

export const aiMonitoringService = new AiMonitoringService();
