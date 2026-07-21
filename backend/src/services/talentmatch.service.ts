import { Types } from 'mongoose';
import type { JobDocument } from '@models/job.model';
import type { IScoreBreakdown, InterviewPriority, JobRecommendationDocument } from '@models/job-recommendation.model';
import type { PortfolioProjectDocument } from '@models/portfolio-project.model';
import type { IJobRepository } from '@interfaces/job-repository.interface';
import type { IProfileRepository } from '@interfaces/profile-repository.interface';
import type { IPortfolioProjectRepository } from '@interfaces/portfolio-project-repository.interface';
import type { IUserRepository } from '@interfaces/user-repository.interface';
import type {
  IJobRecommendationRepository,
  RecommendationListFilters,
  RecommendationSort,
} from '@interfaces/job-recommendation-repository.interface';
import type { ExplanationResult, IExplanationService } from '@interfaces/explanation-service.interface';
import { jobRepository } from '@repositories/job.repository';
import { profileRepository } from '@repositories/profile.repository';
import { portfolioProjectRepository } from '@repositories/portfolio-project.repository';
import { userRepository } from '@repositories/user.repository';
import { jobRecommendationRepository } from '@repositories/job-recommendation.repository';
import { geminiExplanationService } from '@services/ai/talentmatch/gemini-explanation.service';
import {
  computeDeterministicScore,
  interviewPriorityFromScore,
  type ScoringJobInput,
} from '@services/talentmatch/scoring';
import { buildScoringDesignerInput } from '@services/talentmatch/designer-input';
import { enrichDesigners, UNKNOWN_DESIGNER, type DesignerSummary } from '@services/designer-summary';
import { mapWithConcurrency } from '@utils/concurrency';
import { assertOwnership } from '@services/validation.service';
import { ApiError } from '@utils/ApiError';
import { clamp } from '@utils/math';
import { logger } from '@utils/logger';
import { normalizePagination } from '@utils/pagination';
import type { PaginatedResult, PaginationQuery } from '@sawaar/shared';
import { emitAppEvent } from '@events/app-events';

/** A freshly-computed recommendation this good is worth surfacing to the designer directly, not just to the recruiter's candidate list. */
const NEW_RECOMMENDATION_NOTIFY_THRESHOLD = 75;

const MAX_CANDIDATES_PER_GENERATION = 50;
const AI_CONCURRENCY = 5;
const RECOMMENDATION_TTL_DAYS = 14;
const ADJUSTMENT_CLAMP_DELTA = 8;

export interface TopProjectSummary {
  id: string;
  title: string;
  thumbnailUrl: string | null;
}

export interface RecommendationDto {
  id: string;
  jobId: string;
  designer: DesignerSummary;
  score: number;
  deterministicScore: number;
  confidence: number;
  matchedSkills: string[];
  missingSkills: string[];
  portfolioStrength: number;
  breakdown: IScoreBreakdown;
  summary: string;
  reasons: string[];
  interviewPriority: InterviewPriority;
  rank: number | null;
  topProject: TopProjectSummary | null;
  computedAt: Date;
  expiresAt: Date;
}

export interface ExplanationDto {
  summary: string;
  reasons: string[];
  breakdown: IScoreBreakdown;
  confidence: number;
  interviewPriority: InterviewPriority;
}

export interface GenerateRecommendationsOptions {
  force?: boolean;
}

export interface GenerateRecommendationsResult {
  generated: number;
  skipped: boolean;
}

function toRecommendationDto(
  doc: JobRecommendationDocument,
  designer: DesignerSummary,
): RecommendationDto {
  return {
    id: doc.id as string,
    jobId: doc.jobId.toString(),
    designer,
    score: doc.score,
    deterministicScore: doc.deterministicScore,
    confidence: doc.confidence,
    matchedSkills: doc.matchedSkills,
    missingSkills: doc.missingSkills,
    portfolioStrength: doc.portfolioStrength,
    breakdown: doc.breakdown,
    summary: doc.summary,
    reasons: doc.reasons,
    interviewPriority: doc.interviewPriority,
    rank: doc.rank,
    topProject: doc.topProjectId
      ? {
          id: doc.topProjectId.toString(),
          title: doc.topProjectTitle ?? '',
          thumbnailUrl: doc.topProjectThumbnailUrl,
        }
      : null,
    computedAt: doc.computedAt,
    expiresAt: doc.expiresAt,
  };
}

/**
 * Used whenever the AI adjustment layer is unavailable (no API key, quota
 * exhausted, timeout) — a recommendation must still be generated with a
 * usable explanation, per the same "must never fail" rule StyleSense follows.
 */
function buildFallbackExplanation(
  deterministicScore: number,
  matchedSkills: string[],
  missingSkills: string[],
  portfolioStrength: number,
): { summary: string; reasons: string[] } {
  const summary =
    deterministicScore >= 85
      ? 'Strong match based on skills and portfolio.'
      : deterministicScore >= 60
        ? 'Reasonable match with some gaps.'
        : 'Limited match for this role.';

  const reasons: string[] = [];
  if (matchedSkills.length > 0) {
    reasons.push(`Matches ${matchedSkills.length} required skill(s): ${matchedSkills.join(', ')}.`);
  }
  if (missingSkills.length > 0) {
    reasons.push(`Missing ${missingSkills.length} required skill(s): ${missingSkills.join(', ')}.`);
  }
  reasons.push(`Portfolio strength: ${portfolioStrength}/100.`);
  return { summary, reasons };
}

/** Only ever previews a PUBLIC project — a private/draft project isn't the designer's to show a recruiter without them choosing to publish it. */
function pickTopProject(projects: PortfolioProjectDocument[]): PortfolioProjectDocument | null {
  const publicProjects = projects.filter((project) => project.visibility === 'public');
  if (publicProjects.length === 0) {
    return null;
  }
  const withThumbnail = publicProjects.filter((project) => project.thumbnailUrl);
  const pool = withThumbnail.length > 0 ? withThumbnail : publicProjects;
  return pool.reduce((best, current) => (current.createdAt > best.createdAt ? current : best));
}

export class TalentMatchService {
  constructor(
    private readonly jobRepo: IJobRepository = jobRepository,
    private readonly profileRepo: IProfileRepository = profileRepository,
    private readonly portfolioProjectRepo: IPortfolioProjectRepository = portfolioProjectRepository,
    private readonly userRepo: IUserRepository = userRepository,
    private readonly recommendationRepo: IJobRecommendationRepository = jobRecommendationRepository,
    private readonly explanationService: IExplanationService = geminiExplanationService,
  ) {}

  /**
   * The proactive/batch path from docs/BACKEND_SPEC.md § 4.3: skill-overlap
   * prefilter → bounded, concurrency-limited scoring pass → rank → upsert.
   * Never a full designer scan, never more AI calls than the capped pool.
   */
  async generateRecommendations(
    recruiterId: string,
    jobId: string,
    options: GenerateRecommendationsOptions = {},
  ): Promise<GenerateRecommendationsResult> {
    const job = await this.requireJob(jobId);
    assertOwnership(job.recruiterId, recruiterId);

    if (!options.force) {
      const fresh = await this.recommendationRepo.existsFreshByJob(jobId);
      if (fresh) {
        return { generated: 0, skipped: true };
      }
    }

    const candidatePool = await this.profileRepo.findCandidatesBySkills(
      [...job.requiredSkills, ...job.preferredSkills],
      MAX_CANDIDATES_PER_GENERATION,
    );
    if (candidatePool.length === 0) {
      return { generated: 0, skipped: false };
    }

    const jobScoringInput: ScoringJobInput = {
      requiredSkills: job.requiredSkills,
      preferredSkills: job.preferredSkills,
      category: job.category,
      experienceLevel: job.experienceLevel,
    };

    const computed = await mapWithConcurrency(candidatePool, AI_CONCURRENCY, async (candidate) => {
      const projects = await this.portfolioProjectRepo.findAllByOwner(candidate.userId);
      const designerInput = buildScoringDesignerInput(candidate, projects);
      const deterministic = computeDeterministicScore({ job: jobScoringInput, designer: designerInput });

      let explanation: ExplanationResult | null = null;
      try {
        explanation = await this.explanationService.explainMatch({
          jobTitle: job.title,
          jobCategory: job.category,
          deterministicScore: deterministic.deterministicScore,
          breakdown: deterministic.breakdown,
          matchedSkills: deterministic.matchedSkills,
          missingSkills: deterministic.missingSkills,
          portfolioStrength: deterministic.portfolioStrength,
          designerHeadline: candidate.headline,
          designerFacts: [
            `${designerInput.projectCount} portfolio project(s)`,
            `${designerInput.experienceYears} year(s) of experience`,
            designerInput.avgTrendScore !== null
              ? `Trend score: ${Math.round(designerInput.avgTrendScore)}/100`
              : 'No trend score yet',
          ],
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : 'AI explanation failed';
        logger.error('TalentMatch explanation failed', { jobId, designerId: candidate.userId, message });
      }

      const adjustedScore = explanation
        ? clamp(
            explanation.adjustedScore,
            deterministic.deterministicScore - ADJUSTMENT_CLAMP_DELTA,
            deterministic.deterministicScore + ADJUSTMENT_CLAMP_DELTA,
          )
        : deterministic.deterministicScore;
      const finalScore = Math.round(clamp(adjustedScore, 0, 100));

      const confidence = explanation
        ? Math.round((deterministic.dataCompleteness + explanation.confidence) / 2)
        : deterministic.dataCompleteness;

      const fallback = buildFallbackExplanation(
        deterministic.deterministicScore,
        deterministic.matchedSkills,
        deterministic.missingSkills,
        deterministic.portfolioStrength,
      );
      const topProject = pickTopProject(projects);

      return {
        designerId: candidate.userId,
        score: finalScore,
        deterministicScore: deterministic.deterministicScore,
        confidence: clamp(confidence, 0, 100),
        matchedSkills: deterministic.matchedSkills,
        missingSkills: deterministic.missingSkills,
        portfolioStrength: deterministic.portfolioStrength,
        breakdown: deterministic.breakdown,
        summary: explanation?.summary ?? fallback.summary,
        reasons: explanation?.reasons ?? fallback.reasons,
        topProject,
      };
    });

    computed.sort((a, b) => b.score - a.score);

    const now = new Date();
    const expiresAt = new Date(now.getTime() + RECOMMENDATION_TTL_DAYS * 24 * 60 * 60 * 1000);

    await Promise.all(
      computed.map((result, index) =>
        this.recommendationRepo.upsert({
          jobId: job._id,
          designerId: new Types.ObjectId(result.designerId),
          score: result.score,
          deterministicScore: result.deterministicScore,
          confidence: result.confidence,
          matchedSkills: result.matchedSkills,
          missingSkills: result.missingSkills,
          portfolioStrength: result.portfolioStrength,
          breakdown: result.breakdown,
          summary: result.summary,
          reasons: result.reasons,
          interviewPriority: interviewPriorityFromScore(result.score),
          rank: index + 1,
          topProjectId: result.topProject ? new Types.ObjectId(result.topProject.id) : null,
          topProjectTitle: result.topProject?.title ?? null,
          topProjectThumbnailUrl: result.topProject?.thumbnailUrl ?? null,
          computedAt: now,
          expiresAt,
        }),
      ),
    );

    for (const result of computed) {
      if (result.score >= NEW_RECOMMENDATION_NOTIFY_THRESHOLD) {
        emitAppEvent('talentmatch.new_recommended_job', {
          designerId: result.designerId,
          jobId: job.id as string,
          jobTitle: job.title,
          score: result.score,
        });
      }
    }

    return { generated: computed.length, skipped: false };
  }

  async getTopCandidates(
    recruiterId: string,
    jobId: string,
    filters: RecommendationListFilters,
    sort: RecommendationSort,
    pagination: PaginationQuery,
  ): Promise<PaginatedResult<RecommendationDto>> {
    const job = await this.requireJob(jobId);
    assertOwnership(job.recruiterId, recruiterId);

    const normalized = normalizePagination(pagination);
    const { items, totalItems } = await this.recommendationRepo.listByJob(
      jobId,
      filters,
      sort,
      normalized,
    );
    const designers = await enrichDesigners(
      items.map((item) => item.designerId.toString()),
      this.profileRepo,
      this.userRepo,
    );

    return {
      items: items.map((item) =>
        toRecommendationDto(item, designers.get(item.designerId.toString()) ?? UNKNOWN_DESIGNER),
      ),
      page: normalized.page,
      limit: normalized.limit,
      totalItems,
      totalPages: Math.ceil(totalItems / normalized.limit),
    };
  }

  async getRecommendationDetail(recruiterId: string, recommendationId: string): Promise<RecommendationDto> {
    const recommendation = await this.requireRecommendation(recommendationId);
    const job = await this.requireJob(recommendation.jobId.toString());
    assertOwnership(job.recruiterId, recruiterId);

    const designers = await enrichDesigners(
      [recommendation.designerId.toString()],
      this.profileRepo,
      this.userRepo,
    );
    const designer = designers.get(recommendation.designerId.toString()) ?? UNKNOWN_DESIGNER;
    return toRecommendationDto(recommendation, designer);
  }

  async explainRecommendation(recruiterId: string, recommendationId: string): Promise<ExplanationDto> {
    const detail = await this.getRecommendationDetail(recruiterId, recommendationId);
    return {
      summary: detail.summary,
      reasons: detail.reasons,
      breakdown: detail.breakdown,
      confidence: detail.confidence,
      interviewPriority: detail.interviewPriority,
    };
  }

  private async requireJob(jobId: string): Promise<JobDocument> {
    const job = await this.jobRepo.findById(jobId);
    if (!job) {
      throw ApiError.notFound('Job not found');
    }
    return job;
  }

  private async requireRecommendation(id: string): Promise<JobRecommendationDocument> {
    const recommendation = await this.recommendationRepo.findById(id);
    if (!recommendation) {
      throw ApiError.notFound('Recommendation not found');
    }
    return recommendation;
  }
}

export const talentMatchService = new TalentMatchService();
