import { Types } from 'mongoose';
import type {
  IDimensionAnalysis,
  IDistributionSlice,
  ITrendElementInsight,
  ITrendScoreBreakdown,
  TrendDimensionKey,
  TrendScoreDocument,
} from '@models/trend-score.model';
import type { TrendHistoryDocument } from '@models/trend-history.model';
import type { ITrendScoreRepository } from '@interfaces/trend-score-repository.interface';
import type { ITrendHistoryRepository } from '@interfaces/trend-history-repository.interface';
import type { IAIAnalysisRepository } from '@interfaces/ai-analysis-repository.interface';
import type { IPortfolioProjectRepository } from '@interfaces/portfolio-project-repository.interface';
import type {
  ITrendInsightService,
  TrendInsightResult,
} from '@interfaces/trend-insight-service.interface';
import { trendScoreRepository } from '@repositories/trend-score.repository';
import { trendHistoryRepository } from '@repositories/trend-history.repository';
import { aiAnalysisRepository } from '@repositories/ai-image-analysis.repository';
import { portfolioProjectRepository } from '@repositories/portfolio-project.repository';
import { geminiTrendInsightService } from '@services/ai/trendpulse/gemini-trend-insight.service';
import { trendDatasetService } from '@services/trend-dataset.service';
import type { TrendDatasetService } from '@services/trend-dataset.service';
import {
  computeTrendScore,
  trendBand,
  type TrendScoringResult,
} from '@services/trendpulse/scoring';
import {
  aggregatePortfolioSignals,
  groupByProject,
  type AnalysisSignalSource,
} from '@services/trendpulse/aggregate';
import { ApiError } from '@utils/ApiError';
import { clamp } from '@utils/math';
import { logger } from '@utils/logger';
import { emitAppEvent } from '@events/app-events';

const ADJUSTMENT_CLAMP_DELTA = 8;
const ANALYSIS_FRESHNESS_HOURS = 24;
const MAX_HISTORY_POINTS = 50;

export interface TrendReportDto {
  id: string;
  ownerId: string;
  overallScore: number;
  deterministicScore: number;
  confidence: number;
  band: 'strong' | 'moderate' | 'emerging';
  datasetVersion: string;
  datasetSeason: string;
  summary: string;
  breakdown: ITrendScoreBreakdown;
  strengths: ITrendElementInsight[];
  weaknesses: ITrendElementInsight[];
  recommendations: string[];
  dimensionAnalyses: Record<TrendDimensionKey, IDimensionAnalysis>;
  colorDistribution: IDistributionSlice[];
  categoryDistribution: IDistributionSlice[];
  fabricDistribution: IDistributionSlice[];
  seasonDistribution: IDistributionSlice[];
  projectsAnalyzed: number;
  computedAt: Date;
}

export interface TrendHistoryPointDto {
  overallScore: number;
  confidence: number;
  datasetVersion: string;
  projectsAnalyzed: number;
  computedAt: Date;
}

export interface AnalyzeResult {
  report: TrendReportDto;
  /** True when a fresh report already existed and analysis was skipped. */
  skipped: boolean;
}

export function toTrendReportDto(doc: TrendScoreDocument): TrendReportDto {
  return {
    id: doc.id as string,
    ownerId: doc.ownerId.toString(),
    overallScore: doc.overallScore,
    deterministicScore: doc.deterministicScore,
    confidence: doc.confidence,
    band: trendBand(doc.overallScore),
    datasetVersion: doc.datasetVersion,
    datasetSeason: doc.datasetSeason,
    summary: doc.summary,
    breakdown: doc.breakdown,
    strengths: doc.strengths,
    weaknesses: doc.weaknesses,
    recommendations: doc.recommendations,
    dimensionAnalyses: doc.dimensionAnalyses,
    colorDistribution: doc.colorDistribution,
    categoryDistribution: doc.categoryDistribution,
    fabricDistribution: doc.fabricDistribution,
    seasonDistribution: doc.seasonDistribution,
    projectsAnalyzed: doc.projectsAnalyzed,
    computedAt: doc.computedAt,
  };
}

function toHistoryPointDto(doc: TrendHistoryDocument): TrendHistoryPointDto {
  return {
    overallScore: doc.overallScore,
    confidence: doc.confidence,
    datasetVersion: doc.datasetVersion,
    projectsAnalyzed: doc.projectsAnalyzed,
    computedAt: doc.computedAt,
  };
}

function describeElements(elements: ITrendElementInsight[]): string[] {
  return elements.map((e) => `${e.label} (${e.dimension})`);
}

/**
 * Deterministic narrative used whenever the AI layer is unavailable (no API
 * key, quota exhausted, timeout). A trend report must still be produced with
 * usable prose — the same "analysis never fails the user" rule StyleSense and
 * TalentMatch follow.
 */
function buildFallbackInsight(scoring: TrendScoringResult): TrendInsightResult {
  const band = trendBand(scoring.deterministicScore);
  const summary =
    band === 'strong'
      ? 'Your portfolio aligns closely with the current trend cycle.'
      : band === 'moderate'
        ? 'Your portfolio partially aligns with the current trend cycle, with clear room to grow.'
        : 'Your portfolio currently sits outside the dominant trend cycle — an intentional choice for some designers.';

  const recommendations = scoring.missingTrends.length
    ? scoring.missingTrends.map((t) => `Explore ${t.label} (${t.dimension}) — strongly trending right now.`)
    : ['Keep adding analyzed work so TrendPulse can refine this report.'];

  return {
    adjustedScore: scoring.deterministicScore,
    confidence: scoring.dataCompleteness,
    summary,
    strengths: scoring.strengths.map((s) => `${s.label} (${s.dimension})`),
    weaknesses: scoring.weaknesses.map((w) => `${w.label} (${w.dimension})`),
    recommendations,
    dimensionSummaries: {
      style: `Style alignment scores ${scoring.dimensionAnalyses.style.score}/100.`,
      color: `Color alignment scores ${scoring.dimensionAnalyses.color.score}/100.`,
      fabric: `Fabric alignment scores ${scoring.dimensionAnalyses.fabric.score}/100.`,
      season: `Seasonal relevance scores ${scoring.dimensionAnalyses.season.score}/100.`,
    },
  };
}

function isFresh(report: TrendScoreDocument, activeVersion: string): boolean {
  if (report.datasetVersion !== activeVersion) {
    return false;
  }
  const ageMs = Date.now() - report.computedAt.getTime();
  return ageMs < ANALYSIS_FRESHNESS_HOURS * 60 * 60 * 1000;
}

/**
 * TrendPulse orchestrator: aggregates a designer's StyleSense metadata,
 * scores it deterministically against the active curated trend dataset, has
 * the AI layer write the narrative (bounded adjustment only), then persists
 * the report + a history point.
 *
 * It also refreshes every project's embedded `latestTrendScore` snapshot —
 * that field predates this epic (docs/BACKEND_SPEC.md § 1.3) and TalentMatch
 * already reads it, so keeping it current here is what makes TrendPulse
 * integrate rather than duplicate.
 */
export class TrendPulseService {
  constructor(
    private readonly scoreRepo: ITrendScoreRepository = trendScoreRepository,
    private readonly historyRepo: ITrendHistoryRepository = trendHistoryRepository,
    private readonly analysisRepo: IAIAnalysisRepository = aiAnalysisRepository,
    private readonly projectRepo: IPortfolioProjectRepository = portfolioProjectRepository,
    private readonly insightService: ITrendInsightService = geminiTrendInsightService,
    private readonly datasetService: TrendDatasetService = trendDatasetService,
  ) {}

  async analyzePortfolio(ownerId: string, force = false): Promise<AnalyzeResult> {
    const reference = await this.datasetService.getActiveReference();

    const previous = await this.scoreRepo.findByOwner(ownerId);
    if (!force && previous && isFresh(previous, reference.version)) {
      return { report: toTrendReportDto(previous), skipped: true };
    }

    const [analyses, projects] = await Promise.all([
      this.analysisRepo.findCompletedByOwner(ownerId),
      this.projectRepo.findAllByOwner(ownerId),
    ]);

    if (analyses.length === 0) {
      throw ApiError.badRequest(
        'No analyzed portfolio images yet — upload images and let StyleSense analyze them before running TrendPulse.',
      );
    }

    const sources: AnalysisSignalSource[] = analyses.map((doc) => ({
      projectId: doc.projectId.toString(),
      style: doc.style,
      garmentType: doc.garmentType,
      fabric: doc.fabric,
      pattern: doc.pattern,
      occasion: doc.occasion,
      season: doc.season,
      fashionCategory: doc.fashionCategory,
      colorPalette: doc.colorPalette,
    }));

    const signals = aggregatePortfolioSignals(sources, projects.length);
    const scoring = computeTrendScore(signals, reference);

    let insight: TrendInsightResult;
    try {
      insight = await this.insightService.generateInsight({
        datasetVersion: reference.version,
        datasetSeason: reference.season,
        deterministicScore: scoring.deterministicScore,
        breakdown: scoring.breakdown,
        trendingElements: describeElements(scoring.strengths),
        offTrendElements: describeElements(scoring.weaknesses),
        missingTrends: describeElements(scoring.missingTrends),
        projectCount: signals.projectCount,
        imageCount: signals.totalImages,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Trend insight generation failed';
      logger.error('TrendPulse insight failed, falling back to deterministic narrative', {
        ownerId,
        message,
      });
      insight = buildFallbackInsight(scoring);
    }

    // The AI may nudge the score for nuance but never replace it — a wildly
    // different number would make the report undefendable.
    const overallScore = Math.round(
      clamp(
        clamp(
          insight.adjustedScore,
          scoring.deterministicScore - ADJUSTMENT_CLAMP_DELTA,
          scoring.deterministicScore + ADJUSTMENT_CLAMP_DELTA,
        ),
        0,
        100,
      ),
    );
    const confidence = Math.round(
      clamp((scoring.dataCompleteness + insight.confidence) / 2, 0, 100),
    );
    const computedAt = new Date();

    const dimensionAnalyses: Record<TrendDimensionKey, IDimensionAnalysis> = {
      style: { ...scoring.dimensionAnalyses.style, summary: insight.dimensionSummaries.style },
      color: { ...scoring.dimensionAnalyses.color, summary: insight.dimensionSummaries.color },
      fabric: { ...scoring.dimensionAnalyses.fabric, summary: insight.dimensionSummaries.fabric },
      season: { ...scoring.dimensionAnalyses.season, summary: insight.dimensionSummaries.season },
    };

    const saved = await this.scoreRepo.upsertByOwner({
      ownerId: new Types.ObjectId(ownerId),
      overallScore,
      deterministicScore: scoring.deterministicScore,
      confidence,
      datasetVersion: reference.version,
      datasetSeason: reference.season,
      summary: insight.summary,
      breakdown: scoring.breakdown,
      strengths: scoring.strengths,
      weaknesses: scoring.weaknesses,
      recommendations: insight.recommendations,
      dimensionAnalyses,
      colorDistribution: scoring.colorDistribution,
      categoryDistribution: scoring.categoryDistribution,
      fabricDistribution: scoring.fabricDistribution,
      seasonDistribution: scoring.seasonDistribution,
      projectsAnalyzed: projects.length,
      provider: 'gemini',
      computedAt,
    });

    await this.historyRepo.append({
      ownerId: new Types.ObjectId(ownerId),
      overallScore,
      confidence,
      datasetVersion: reference.version,
      projectsAnalyzed: projects.length,
      computedAt,
    });

    await this.refreshProjectSnapshots(sources, reference, confidence, computedAt);

    if (previous && overallScore > previous.overallScore) {
      emitAppEvent('trendpulse.score_improved', { userId: ownerId, newScore: overallScore, delta: overallScore - previous.overallScore });
    } else {
      emitAppEvent('trendpulse.analysis_ready', { userId: ownerId, scoreId: saved.id as string });
    }

    return { report: toTrendReportDto(saved), skipped: false };
  }

  async getReport(ownerId: string): Promise<TrendReportDto | null> {
    const report = await this.scoreRepo.findByOwner(ownerId);
    return report ? toTrendReportDto(report) : null;
  }

  async getHistory(ownerId: string): Promise<TrendHistoryPointDto[]> {
    const history = await this.historyRepo.listByOwner(ownerId, MAX_HISTORY_POINTS);
    // Repo returns newest-first (index-aligned); the timeline graph reads left-to-right in time.
    return history.reverse().map(toHistoryPointDto);
  }

  /**
   * Recomputes each project's own deterministic trend score and writes the
   * embedded snapshot. Purely local math (no AI call per project), so this
   * stays cheap regardless of portfolio size.
   */
  private async refreshProjectSnapshots(
    sources: AnalysisSignalSource[],
    reference: Awaited<ReturnType<TrendDatasetService['getActiveReference']>>,
    confidence: number,
    computedAt: Date,
  ): Promise<void> {
    const byProject = groupByProject(sources);

    await Promise.all(
      [...byProject.entries()].map(([projectId, projectAnalyses]) => {
        const projectSignals = aggregatePortfolioSignals(projectAnalyses, 1);
        const projectScoring = computeTrendScore(projectSignals, reference);
        return this.projectRepo.updateLatestTrendScore(projectId, {
          score: projectScoring.deterministicScore,
          confidence,
          computedAt,
        });
      }),
    );
  }
}

export const trendPulseService = new TrendPulseService();
