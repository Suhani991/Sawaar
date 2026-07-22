import type { IProfileRepository } from '@interfaces/profile-repository.interface';
import type { IUserRepository } from '@interfaces/user-repository.interface';
import type { IPortfolioProjectRepository } from '@interfaces/portfolio-project-repository.interface';
import type { ICollaborationRepository } from '@interfaces/collaboration-repository.interface';
import type { IJobRepository } from '@interfaces/job-repository.interface';
import type { IJobRecommendationRepository } from '@interfaces/job-recommendation-repository.interface';
import { profileRepository } from '@repositories/profile.repository';
import { userRepository } from '@repositories/user.repository';
import { portfolioProjectRepository } from '@repositories/portfolio-project.repository';
import { collaborationRepository } from '@repositories/collaboration.repository';
import { jobRepository } from '@repositories/job.repository';
import { jobRecommendationRepository } from '@repositories/job-recommendation.repository';
import { toPublicProfileDto, type PublicProfileDto } from '@services/profile.service';
import { toProjectDto, type ProjectDto } from '@services/portfolio-project.service';
import { toCollaborationDto, type CollaborationDto } from '@services/collaboration/dto';
import { toJobDto, type JobDto } from '@services/job.service';
import { postService, type PostFeedQuery, type PostDto } from '@services/post.service';
import type { CursorPaginatedResult } from '@sawaar/shared';

const DEFAULT_LIMIT = 10;

export interface RecommendedJobDto {
  job: JobDto;
  score: number;
  matchedSkills: string[];
  missingSkills: string[];
  summary: string;
}

/**
 * "Discovery" — Recommended Designers/Jobs/Collaborations, Trending
 * Portfolios/Posts, and Editor's Picks. Deliberately thin: Recommended Jobs
 * reuses TalentMatch's existing per-designer scored recommendations
 * (job-recommendation.repository.ts's `listByDesigner`, added for this
 * module but reading data TalentMatch already computes), Recommended
 * Designers/Collaborations reuse the exact skill-overlap prefilter
 * TalentMatch/Collaboration-recommendation already use, and Trending
 * Posts/Editor's Picks delegate straight to PostService (already built in
 * the Community Feed sprint) — nothing here recomputes a score another
 * module already owns.
 */
export class DiscoveryService {
  constructor(
    private readonly profileRepo: IProfileRepository = profileRepository,
    private readonly userRepo: IUserRepository = userRepository,
    private readonly portfolioRepo: IPortfolioProjectRepository = portfolioProjectRepository,
    private readonly collaborationRepo: ICollaborationRepository = collaborationRepository,
    private readonly jobRepo: IJobRepository = jobRepository,
    private readonly jobRecommendationRepo: IJobRecommendationRepository = jobRecommendationRepository,
  ) {}

  async recommendedDesigners(userId: string, limit = DEFAULT_LIMIT): Promise<PublicProfileDto[]> {
    const profile = await this.profileRepo.findByUserId(userId);
    if (!profile || profile.skills.length === 0) {
      return [];
    }

    const candidates = await this.profileRepo.findCandidatesBySkills(profile.skills, limit + 1);
    const rankedIds = candidates.map((c) => c.userId).filter((id) => id !== userId).slice(0, limit);
    if (rankedIds.length === 0) {
      return [];
    }

    const [users, profiles] = await Promise.all([
      this.userRepo.findByIds(rankedIds),
      this.profileRepo.findByUserIds(rankedIds),
    ]);
    const usersById = new Map(users.map((user) => [user.id as string, user]));
    const profilesById = new Map(profiles.map((p) => [p.userId.toString(), p]));

    const items: PublicProfileDto[] = [];
    for (const id of rankedIds) {
      const user = usersById.get(id);
      const targetProfile = profilesById.get(id);
      if (user && targetProfile && !user.isSuspended) {
        items.push(toPublicProfileDto(user, targetProfile));
      }
    }
    return items;
  }

  async recommendedJobs(designerId: string, limit = DEFAULT_LIMIT): Promise<RecommendedJobDto[]> {
    const recs = await this.jobRecommendationRepo.listByDesigner(designerId, limit);
    if (recs.length === 0) {
      return [];
    }
    const jobs = await Promise.all(recs.map((rec) => this.jobRepo.findById(rec.jobId.toString())));
    const items: RecommendedJobDto[] = [];
    recs.forEach((rec, index) => {
      const job = jobs[index];
      if (job && job.status === 'open') {
        items.push({
          job: toJobDto(job),
          score: rec.score,
          matchedSkills: rec.matchedSkills,
          missingSkills: rec.missingSkills,
          summary: rec.summary,
        });
      }
    });
    return items;
  }

  async recommendedCollaborations(userId: string, limit = DEFAULT_LIMIT): Promise<CollaborationDto[]> {
    const profile = await this.profileRepo.findByUserId(userId);
    if (!profile || profile.skills.length === 0) {
      return [];
    }
    const docs = await this.collaborationRepo.recommendForSkills(profile.skills, userId, limit);
    return docs.map((doc) => toCollaborationDto(doc));
  }

  async trendingPortfolios(limit = DEFAULT_LIMIT): Promise<ProjectDto[]> {
    const docs = await this.portfolioRepo.listTrending(limit);
    return docs.map(toProjectDto);
  }

  async trendingPosts(query: PostFeedQuery, viewerId?: string): Promise<CursorPaginatedResult<PostDto>> {
    return postService.getTrendingFeed(query, viewerId);
  }

  async editorsPicks(query: PostFeedQuery, viewerId?: string): Promise<CursorPaginatedResult<PostDto>> {
    return postService.getEditorsPicksFeed(query, viewerId);
  }
}

export const discoveryService = new DiscoveryService();
