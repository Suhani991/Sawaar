import type { CollaborationDto } from '@services/collaboration/dto';
import type { ICollaborationRepository } from '@interfaces/collaboration-repository.interface';
import type { ICollaborationMemberRepository } from '@interfaces/collaboration-member-repository.interface';
import type { IProfileRepository, CandidateProfile } from '@interfaces/profile-repository.interface';
import type { IPortfolioProjectRepository } from '@interfaces/portfolio-project-repository.interface';
import type { IUserRepository } from '@interfaces/user-repository.interface';
import type { ICollaborationInvitationRepository } from '@interfaces/collaboration-invitation-repository.interface';
import { collaborationRepository } from '@repositories/collaboration.repository';
import { collaborationMemberRepository } from '@repositories/collaboration-member.repository';
import { profileRepository } from '@repositories/profile.repository';
import { portfolioProjectRepository } from '@repositories/portfolio-project.repository';
import { userRepository } from '@repositories/user.repository';
import { collaborationInvitationRepository } from '@repositories/collaboration-invitation.repository';
import { computeCollaborationScore, type CollaborationScoreBreakdown } from '@services/collaboration/scoring';
import { buildScoringDesignerInput } from '@services/talentmatch/designer-input';
import { enrichDesigners, UNKNOWN_DESIGNER, type DesignerSummary } from '@services/designer-summary';
import { toCollaborationDto } from '@services/collaboration/dto';
import { normalizePagination } from '@utils/pagination';
import { ApiError } from '@utils/ApiError';
import type { PaginatedResult, PaginationQuery } from '@sawaar/shared';

const MAX_CANDIDATES_PREFILTER = 50;
const MAX_RECOMMENDATIONS = 10;

export interface RecommendedCollaboratorDto {
  designer: DesignerSummary;
  score: number;
  breakdown: CollaborationScoreBreakdown;
  matchedSkills: string[];
  missingSkills: string[];
  portfolioStrength: number;
  reasons: string[];
}

export interface SkillSuggestionDto {
  skill: string;
  count: number;
}

function buildReasons(matchedSkills: string[], missingSkills: string[], portfolioStrength: number): string[] {
  const reasons: string[] = [];
  if (matchedSkills.length > 0) {
    reasons.push(`Matches ${matchedSkills.length} required skill(s): ${matchedSkills.join(', ')}.`);
  }
  if (missingSkills.length > 0) {
    reasons.push(`Missing ${missingSkills.length} required skill(s): ${missingSkills.join(', ')}.`);
  }
  reasons.push(`Portfolio strength: ${portfolioStrength}/100.`);
  return reasons;
}

/**
 * Reuses TalentMatch's exact prefilter-then-score shape (cheap indexed
 * skill-overlap query before any per-candidate work, bounded concurrency-free
 * since this is pure computation with no AI call) — see services/collaboration/scoring.ts
 * for why this needs its own deterministic scorer rather than TalentMatch's.
 */
export class CollaborationRecommendationService {
  constructor(
    private readonly collaborationRepo: ICollaborationRepository = collaborationRepository,
    private readonly memberRepo: ICollaborationMemberRepository = collaborationMemberRepository,
    private readonly profileRepo: IProfileRepository = profileRepository,
    private readonly portfolioProjectRepo: IPortfolioProjectRepository = portfolioProjectRepository,
    private readonly userRepo: IUserRepository = userRepository,
    private readonly invitationRepo: ICollaborationInvitationRepository = collaborationInvitationRepository,
  ) {}

  async getRecommendedCollaborators(userId: string, collaborationId: string): Promise<RecommendedCollaboratorDto[]> {
    const collaboration = await this.collaborationRepo.findById(collaborationId);
    if (!collaboration) {
      throw ApiError.notFound('Collaboration not found');
    }

    const isOwner = collaboration.ownerId.toString() === userId;
    if (!isOwner) {
      const membership = await this.memberRepo.findByCollaborationAndUser(collaborationId, userId);
      if (!membership) {
        throw ApiError.notFound('Collaboration not found');
      }
    }

    if (collaboration.requiredSkills.length === 0) {
      return [];
    }

    const [existingMembers, pendingInvitations, candidates] = await Promise.all([
      this.memberRepo.listByCollaboration(collaborationId),
      this.invitationRepo.listByCollaboration(collaborationId, 'pending'),
      this.profileRepo.findCandidatesBySkills(collaboration.requiredSkills, MAX_CANDIDATES_PREFILTER),
    ]);

    const excludedIds = new Set<string>([
      collaboration.ownerId.toString(),
      ...existingMembers.map((member) => member.userId.toString()),
      ...pendingInvitations.map((invitation) => invitation.inviteeId.toString()),
    ]);
    const candidatePool = candidates.filter((candidate) => !excludedIds.has(candidate.userId));

    const scored = await Promise.all(
      candidatePool.map(async (candidate: CandidateProfile) => {
        const projects = await this.portfolioProjectRepo.findAllByOwner(candidate.userId);
        const designerInput = buildScoringDesignerInput(candidate, projects);
        const result = computeCollaborationScore({
          requirement: { requiredSkills: collaboration.requiredSkills, category: collaboration.category },
          candidate: designerInput,
        });
        return { designerId: candidate.userId, result };
      }),
    );

    scored.sort((a, b) => b.result.deterministicScore - a.result.deterministicScore);
    const top = scored.slice(0, MAX_RECOMMENDATIONS);

    const designers = await enrichDesigners(
      top.map((entry) => entry.designerId),
      this.profileRepo,
      this.userRepo,
    );

    return top.map((entry) => ({
      designer: designers.get(entry.designerId) ?? UNKNOWN_DESIGNER,
      score: entry.result.deterministicScore,
      breakdown: entry.result.breakdown,
      matchedSkills: entry.result.matchedSkills,
      missingSkills: entry.result.missingSkills,
      portfolioStrength: entry.result.portfolioStrength,
      reasons: buildReasons(entry.result.matchedSkills, entry.result.missingSkills, entry.result.portfolioStrength),
    }));
  }

  /** "Popular Collaboration Projects" discovery — the public listing sorted by team size. */
  async getPopularCollaborations(pagination: PaginationQuery): Promise<PaginatedResult<CollaborationDto>> {
    const normalized = normalizePagination(pagination);
    const { items, totalItems } = await this.collaborationRepo.listPublic({}, 'popular', normalized);

    return {
      items: items.map((item) => toCollaborationDto(item)),
      page: normalized.page,
      limit: normalized.limit,
      totalItems,
      totalPages: Math.ceil(totalItems / normalized.limit),
    };
  }

  /** "Suggested Skills" discovery — most in-demand skills across public active projects. */
  async getSuggestedSkills(limit = 20): Promise<SkillSuggestionDto[]> {
    return this.collaborationRepo.getTopRequiredSkills(limit);
  }
}

export const collaborationRecommendationService = new CollaborationRecommendationService();
