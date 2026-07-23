import { describe, it, expect, vi } from 'vitest';
import { Types } from 'mongoose';
import { TrendPulseService } from '@services/trendpulse.service';
import type { TrendScoreDocument } from '@models/trend-score.model';
import type { TrendHistoryDocument } from '@models/trend-history.model';
import type { AIImageAnalysisDocument } from '@models/ai-image-analysis.model';
import type { PortfolioProjectDocument } from '@models/portfolio-project.model';
import type { ITrendScoreRepository } from '@interfaces/trend-score-repository.interface';
import type { ITrendHistoryRepository } from '@interfaces/trend-history-repository.interface';
import type { IAIAnalysisRepository } from '@interfaces/ai-analysis-repository.interface';
import type { IPortfolioProjectRepository } from '@interfaces/portfolio-project-repository.interface';
import type {
  ITrendInsightService,
  TrendInsightResult,
} from '@interfaces/trend-insight-service.interface';
import type { TrendDatasetService } from '@services/trend-dataset.service';
import { TREND_REFERENCE_V1 } from '@services/ai/trendpulse/trend-reference-data';

const ownerId = new Types.ObjectId();
const projectId = new Types.ObjectId();

function createMockScoreRepo(overrides: Partial<ITrendScoreRepository> = {}): ITrendScoreRepository {
  return {
    upsertByOwner: vi.fn().mockImplementation((input) => ({
      id: 'trend-1',
      ...input,
      dimensionAnalyses: input.dimensionAnalyses,
    })),
    findByOwner: vi.fn().mockResolvedValue(null),
    countAll: vi.fn().mockResolvedValue(0),
    ...overrides,
  };
}

function createMockHistoryRepo(
  overrides: Partial<ITrendHistoryRepository> = {},
): ITrendHistoryRepository {
  return {
    append: vi.fn().mockResolvedValue({} as TrendHistoryDocument),
    listByOwner: vi.fn().mockResolvedValue([]),
    ...overrides,
  };
}

function createMockAnalysisRepo(
  overrides: Partial<IAIAnalysisRepository> = {},
): IAIAnalysisRepository {
  return {
    create: vi.fn(),
    findById: vi.fn(),
    findByMediaId: vi.fn(),
    findByMediaIds: vi.fn().mockResolvedValue([]),
    markCompleted: vi.fn(),
    markFailed: vi.fn(),
    findCompletedByOwner: vi.fn().mockResolvedValue([]),
    deleteByMediaId: vi.fn(),
    getFieldDistribution: vi.fn().mockResolvedValue([]),
    countByStatus: vi.fn().mockResolvedValue(0),
    listRecentByStatus: vi.fn().mockResolvedValue([]),
    ...overrides,
  };
}

function createMockProjectRepo(
  overrides: Partial<IPortfolioProjectRepository> = {},
): IPortfolioProjectRepository {
  return {
    create: vi.fn(),
    findById: vi.fn(),
    updateById: vi.fn(),
    deleteById: vi.fn(),
    incrementMediaCount: vi.fn(),
    incrementEngagementCount: vi.fn(),
    setThumbnail: vi.fn(),
    updateAggregateAiTags: vi.fn(),
    updateLatestTrendScore: vi.fn(),
    listByOwner: vi.fn(),
    listPublic: vi.fn(),
    findAllByOwner: vi.fn().mockResolvedValue([{ id: projectId.toString() } as PortfolioProjectDocument]),
    searchAdvanced: vi.fn().mockResolvedValue([]),
    listTrending: vi.fn().mockResolvedValue([]),
    getCategoryDistribution: vi.fn().mockResolvedValue([]),
    getTopOwners: vi.fn().mockResolvedValue([]),
    sumEngagementByOwner: vi.fn().mockResolvedValue({ views: 0, likes: 0, comments: 0, bookmarks: 0 }),
    setModerationStatus: vi.fn().mockResolvedValue(undefined),
    countAll: vi.fn().mockResolvedValue(0),
    incrementViewsCount: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

function createMockInsightService(
  overrides: Partial<ITrendInsightService> = {},
): ITrendInsightService {
  return {
    generateInsight: vi.fn().mockResolvedValue(fakeInsight()),
    ...overrides,
  };
}

/** The dataset service is a concrete class (not an interface) — stub just the slice used. */
function createMockDatasetService(): TrendDatasetService {
  return {
    getActiveReference: vi.fn().mockResolvedValue(TREND_REFERENCE_V1),
  } as unknown as TrendDatasetService;
}

function fakeInsight(overrides: Partial<TrendInsightResult> = {}): TrendInsightResult {
  return {
    adjustedScore: 80,
    confidence: 90,
    summary: 'Strongly aligned with luxury minimalism.',
    strengths: ['Neutral palette'],
    weaknesses: ['Little structured tailoring'],
    recommendations: ['Add structured tailoring.'],
    dimensionSummaries: {
      style: 'Style is on-trend.',
      color: 'Colors are on-trend.',
      fabric: 'Fabrics are on-trend.',
      season: 'Seasonally relevant.',
    },
    ...overrides,
  };
}

function fakeAnalysis(overrides: Partial<AIImageAnalysisDocument> = {}): AIImageAnalysisDocument {
  return {
    projectId,
    ownerId,
    style: 'minimalist',
    garmentType: 'oversized blazer',
    fabric: 'linen',
    pattern: 'solid',
    occasion: 'workwear',
    season: 'spring',
    fashionCategory: 'tailoring',
    colorPalette: ['ivory', 'beige'],
    ...overrides,
  } as unknown as AIImageAnalysisDocument;
}

function fakeStoredReport(overrides: Partial<TrendScoreDocument> = {}): TrendScoreDocument {
  return {
    id: 'trend-1',
    ownerId,
    overallScore: 80,
    deterministicScore: 78,
    confidence: 90,
    datasetVersion: TREND_REFERENCE_V1.version,
    datasetSeason: TREND_REFERENCE_V1.season,
    summary: 'cached',
    breakdown: {},
    strengths: [],
    weaknesses: [],
    recommendations: [],
    dimensionAnalyses: {},
    colorDistribution: [],
    categoryDistribution: [],
    fabricDistribution: [],
    seasonDistribution: [],
    projectsAnalyzed: 1,
    computedAt: new Date(),
    ...overrides,
  } as unknown as TrendScoreDocument;
}

function buildService(overrides: {
  scoreRepo?: ITrendScoreRepository;
  historyRepo?: ITrendHistoryRepository;
  analysisRepo?: IAIAnalysisRepository;
  projectRepo?: IPortfolioProjectRepository;
  insightService?: ITrendInsightService;
} = {}) {
  return new TrendPulseService(
    overrides.scoreRepo ?? createMockScoreRepo(),
    overrides.historyRepo ?? createMockHistoryRepo(),
    overrides.analysisRepo ??
      createMockAnalysisRepo({ findCompletedByOwner: vi.fn().mockResolvedValue([fakeAnalysis()]) }),
    overrides.projectRepo ?? createMockProjectRepo(),
    overrides.insightService ?? createMockInsightService(),
    createMockDatasetService(),
  );
}

describe('TrendPulseService.analyzePortfolio', () => {
  it('rejects analysis when the designer has no completed StyleSense analyses yet', async () => {
    const service = buildService({
      analysisRepo: createMockAnalysisRepo({ findCompletedByOwner: vi.fn().mockResolvedValue([]) }),
    });

    await expect(service.analyzePortfolio(ownerId.toString())).rejects.toMatchObject({
      statusCode: 400,
    });
  });

  it('scores the portfolio, persists the report, and appends a history point', async () => {
    const scoreRepo = createMockScoreRepo();
    const historyRepo = createMockHistoryRepo();
    const service = buildService({ scoreRepo, historyRepo });

    const { report, skipped } = await service.analyzePortfolio(ownerId.toString());

    expect(skipped).toBe(false);
    expect(scoreRepo.upsertByOwner).toHaveBeenCalledOnce();
    expect(historyRepo.append).toHaveBeenCalledOnce();
    expect(report.summary).toBe('Strongly aligned with luxury minimalism.');
    expect(report.recommendations).toEqual(['Add structured tailoring.']);
  });

  it("refreshes each project's embedded latestTrendScore so TalentMatch keeps working", async () => {
    const projectRepo = createMockProjectRepo();
    const service = buildService({ projectRepo });

    await service.analyzePortfolio(ownerId.toString());

    expect(projectRepo.updateLatestTrendScore).toHaveBeenCalledWith(
      projectId.toString(),
      expect.objectContaining({ score: expect.any(Number), confidence: expect.any(Number) }),
    );
  });

  it('skips re-analysis when a fresh report for the active dataset already exists', async () => {
    const scoreRepo = createMockScoreRepo({
      findByOwner: vi.fn().mockResolvedValue(fakeStoredReport()),
    });
    const insightService = createMockInsightService();
    const service = buildService({ scoreRepo, insightService });

    const { skipped, report } = await service.analyzePortfolio(ownerId.toString());

    expect(skipped).toBe(true);
    expect(report.summary).toBe('cached');
    expect(insightService.generateInsight).not.toHaveBeenCalled();
    expect(scoreRepo.upsertByOwner).not.toHaveBeenCalled();
  });

  it('recomputes despite a fresh report when force is set (the Refresh endpoint)', async () => {
    const scoreRepo = createMockScoreRepo({
      findByOwner: vi.fn().mockResolvedValue(fakeStoredReport()),
    });
    const service = buildService({ scoreRepo });

    const { skipped } = await service.analyzePortfolio(ownerId.toString(), true);

    expect(skipped).toBe(false);
    expect(scoreRepo.upsertByOwner).toHaveBeenCalledOnce();
  });

  it('treats a report computed against a superseded dataset version as stale', async () => {
    const scoreRepo = createMockScoreRepo({
      findByOwner: vi.fn().mockResolvedValue(fakeStoredReport({ datasetVersion: 'v2024.0' })),
    });
    const service = buildService({ scoreRepo });

    const { skipped } = await service.analyzePortfolio(ownerId.toString());

    expect(skipped).toBe(false);
    expect(scoreRepo.upsertByOwner).toHaveBeenCalledOnce();
  });

  it('treats a report older than the freshness window as stale', async () => {
    const twoDaysAgo = new Date(Date.now() - 48 * 60 * 60 * 1000);
    const scoreRepo = createMockScoreRepo({
      findByOwner: vi.fn().mockResolvedValue(fakeStoredReport({ computedAt: twoDaysAgo })),
    });
    const service = buildService({ scoreRepo });

    const { skipped } = await service.analyzePortfolio(ownerId.toString());
    expect(skipped).toBe(false);
  });

  it('clamps a wildly different AI-adjusted score to within ±8 of the deterministic score', async () => {
    const scoreRepo = createMockScoreRepo();
    const insightService = createMockInsightService({
      generateInsight: vi.fn().mockResolvedValue(fakeInsight({ adjustedScore: 100 })),
    });
    const service = buildService({ scoreRepo, insightService });

    await service.analyzePortfolio(ownerId.toString());

    const saved = vi.mocked(scoreRepo.upsertByOwner).mock.calls[0][0];
    expect(saved.overallScore).toBeLessThanOrEqual(saved.deterministicScore + 8);
    expect(saved.overallScore).toBeGreaterThanOrEqual(saved.deterministicScore - 8);
  });

  it('falls back to a deterministic narrative without throwing when the AI layer fails', async () => {
    const scoreRepo = createMockScoreRepo();
    const insightService = createMockInsightService({
      generateInsight: vi.fn().mockRejectedValue(new Error('Gemini is down')),
    });
    const service = buildService({ scoreRepo, insightService });

    const { report } = await service.analyzePortfolio(ownerId.toString());

    expect(report.summary).toBeTruthy();
    expect(report.recommendations.length).toBeGreaterThan(0);
    // With no AI adjustment, the final score must equal the deterministic one.
    const saved = vi.mocked(scoreRepo.upsertByOwner).mock.calls[0][0];
    expect(saved.overallScore).toBe(saved.deterministicScore);
  });

  it('stamps the active dataset version onto the report for traceability', async () => {
    const scoreRepo = createMockScoreRepo();
    const service = buildService({ scoreRepo });

    const { report } = await service.analyzePortfolio(ownerId.toString());
    expect(report.datasetVersion).toBe(TREND_REFERENCE_V1.version);
  });
});

describe('TrendPulseService.getReport / getHistory', () => {
  it('returns null when the designer has never run an analysis', async () => {
    const service = buildService({ scoreRepo: createMockScoreRepo() });
    expect(await service.getReport(ownerId.toString())).toBeNull();
  });

  it('returns history oldest-first so the timeline graph reads left-to-right in time', async () => {
    const newest = { overallScore: 90, computedAt: new Date('2026-03-01') } as TrendHistoryDocument;
    const oldest = { overallScore: 70, computedAt: new Date('2026-01-01') } as TrendHistoryDocument;
    const historyRepo = createMockHistoryRepo({
      // Repository returns newest-first (index-aligned).
      listByOwner: vi.fn().mockResolvedValue([newest, oldest]),
    });
    const service = buildService({ historyRepo });

    const history = await service.getHistory(ownerId.toString());

    expect(history[0].overallScore).toBe(70);
    expect(history[1].overallScore).toBe(90);
  });
});
