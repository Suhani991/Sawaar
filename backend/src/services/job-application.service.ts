import { Types } from 'mongoose';
import type {
  ApplicationStatus,
  IApplicationMatchScore,
  InterviewStatus,
  JobApplicationDocument,
} from '@models/job-application.model';
import type { JobDocument } from '@models/job.model';
import type {
  CreateJobApplicationInput,
  IJobApplicationRepository,
  UpdateJobApplicationStatusInput,
} from '@interfaces/job-application-repository.interface';
import type { IJobRepository } from '@interfaces/job-repository.interface';
import type { IProfileRepository } from '@interfaces/profile-repository.interface';
import type { IPortfolioProjectRepository } from '@interfaces/portfolio-project-repository.interface';
import type { IUserRepository } from '@interfaces/user-repository.interface';
import type { ICloudinaryService } from '@interfaces/cloudinary-service.interface';
import { jobApplicationRepository } from '@repositories/job-application.repository';
import { jobRepository } from '@repositories/job.repository';
import { profileRepository } from '@repositories/profile.repository';
import { portfolioProjectRepository } from '@repositories/portfolio-project.repository';
import { userRepository } from '@repositories/user.repository';
import { cloudinaryService } from '@services/cloudinary.service';
import { enrichDesigners, UNKNOWN_DESIGNER, type DesignerSummary } from '@services/designer-summary';
import { computeDeterministicScore, type ScoringJobInput } from '@services/talentmatch/scoring';
import { buildScoringDesignerInput } from '@services/talentmatch/designer-input';
import { computeExperienceYears } from '@utils/experience';
import { assertOwnership } from '@services/validation.service';
import { assertValidResumeFile } from '@utils/media-validation';
import { normalizeCursorPagination, buildCursorPage } from '@utils/cursor-pagination';
import { ApiError } from '@utils/ApiError';
import { env } from '@config/env';
import type { CursorPaginatedResult } from '@sawaar/shared';
import { emitAppEvent } from '@events/app-events';

/** Matches the fallback explanation's own "high match" threshold (talentmatch/prompt-builder.ts). */
const HIGH_MATCH_THRESHOLD = 85;

export interface ApplicationDto {
  id: string;
  jobId: string;
  designerId: string;
  designer: DesignerSummary | null;
  coverNote: string | null;
  resumeUrl: string | null;
  attachedPortfolioProjectId: string | null;
  matchScore: IApplicationMatchScore | null;
  status: ApplicationStatus;
  interviewStatus: InterviewStatus;
  interviewAt: Date | null;
  /** Only populated for the recruiter reading their own job's applicants — never sent to the designer. */
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateApplicationDto {
  coverNote?: string;
  attachedPortfolioProjectId?: string;
}

export interface UpdateApplicationStatusDto {
  status?: ApplicationStatus;
  interviewStatus?: InterviewStatus;
  interviewAt?: Date | null;
  notes?: string;
}

export interface ApplicationFeedQuery {
  cursor?: string;
  limit?: number;
}

function toDto(app: JobApplicationDocument, designer: DesignerSummary | null, includeNotes: boolean): ApplicationDto {
  return {
    id: app.id as string,
    jobId: app.jobId.toString(),
    designerId: app.designerId.toString(),
    designer,
    coverNote: app.coverNote,
    resumeUrl: app.resumeUrl,
    attachedPortfolioProjectId: app.attachedPortfolioProjectId?.toString() ?? null,
    matchScore: app.matchScore,
    status: app.status,
    interviewStatus: app.interviewStatus,
    interviewAt: app.interviewAt,
    notes: includeNotes ? app.notes : null,
    createdAt: app.createdAt,
    updatedAt: app.updatedAt,
  };
}

/**
 * Builds a human-readable rollup of the deterministic breakdown — no AI call
 * (see job-application.service.ts's module doc / Sprint 10 design notes):
 * an applicant match score must exist immediately and cheaply for every
 * application, while the recruiter's curated "top candidates" view is where
 * TalentMatch's AI-adjusted, explained score already lives.
 */
function buildMatchExplanation(matchedSkills: string[], missingSkills: string[], portfolioStrength: number): string {
  const parts: string[] = [];
  if (matchedSkills.length > 0) {
    parts.push(`Matches ${matchedSkills.length} required skill(s): ${matchedSkills.join(', ')}.`);
  }
  if (missingSkills.length > 0) {
    parts.push(`Missing ${missingSkills.length} required skill(s): ${missingSkills.join(', ')}.`);
  }
  parts.push(`Portfolio strength: ${portfolioStrength}/100.`);
  return parts.join(' ');
}

/**
 * Applications — the reactive half of the Job×Designer relationship
 * TalentMatch's proactive candidate ranking doesn't cover. Per docs/BACKEND_SPEC.md
 * § 1.11 (planned in Epic 8, built here in Sprint 10).
 */
export class JobApplicationService {
  constructor(
    private readonly applicationRepo: IJobApplicationRepository = jobApplicationRepository,
    private readonly jobRepo: IJobRepository = jobRepository,
    private readonly profileRepo: IProfileRepository = profileRepository,
    private readonly portfolioProjectRepo: IPortfolioProjectRepository = portfolioProjectRepository,
    private readonly userRepo: IUserRepository = userRepository,
    private readonly cloudinary: ICloudinaryService = cloudinaryService,
  ) {}

  async apply(
    designerId: string,
    jobId: string,
    dto: CreateApplicationDto,
    resumeFile?: Express.Multer.File,
  ): Promise<ApplicationDto> {
    const job = await this.jobRepo.findById(jobId);
    if (!job || job.status !== 'open') {
      throw ApiError.notFound('Job not found or is no longer accepting applications');
    }

    const existing = await this.applicationRepo.findByJobAndDesigner(jobId, designerId);
    if (existing) {
      throw ApiError.conflict('You have already applied to this job');
    }

    if (dto.attachedPortfolioProjectId) {
      const project = await this.portfolioProjectRepo.findById(dto.attachedPortfolioProjectId);
      if (!project) {
        throw ApiError.badRequest('Portfolio project not found');
      }
      assertOwnership(project.ownerId, designerId, 'You can only attach your own portfolio projects');
    }

    let resumeUrl: string | undefined;
    let resumePublicId: string | undefined;
    if (resumeFile) {
      assertValidResumeFile(resumeFile);
      const folder = `sawaar/${env.NODE_ENV}/resumes/${designerId}`;
      const result = await this.cloudinary.uploadRaw(resumeFile.buffer, folder);
      resumeUrl = result.url;
      resumePublicId = result.publicId;
    }

    const matchScore = await this.computeMatchScore(designerId, {
      requiredSkills: job.requiredSkills,
      preferredSkills: job.preferredSkills,
      category: job.category,
      experienceLevel: job.experienceLevel,
    });

    const input: CreateJobApplicationInput = {
      jobId: job._id,
      designerId: new Types.ObjectId(designerId),
      coverNote: dto.coverNote,
      resumeUrl,
      resumePublicId,
      attachedPortfolioProjectId: dto.attachedPortfolioProjectId
        ? new Types.ObjectId(dto.attachedPortfolioProjectId)
        : undefined,
      matchScore: matchScore ?? undefined,
    };

    const application = await this.applicationRepo.create(input);
    await this.jobRepo.incrementCount(jobId, 'applicationsCount', 1);

    emitAppEvent('jobs.application_submitted', {
      recruiterId: job.recruiterId.toString(),
      applicantId: designerId,
      jobId,
      jobTitle: job.title,
      applicationId: application.id as string,
    });
    if (matchScore !== null && matchScore.score >= HIGH_MATCH_THRESHOLD) {
      emitAppEvent('recruiter.high_match_candidate', {
        recruiterId: job.recruiterId.toString(),
        jobId,
        jobTitle: job.title,
        designerId,
        score: matchScore.score,
      });
    }

    return toDto(application, null, false);
  }

  async withdraw(designerId: string, applicationId: string): Promise<void> {
    const application = await this.requireApplication(applicationId);
    assertOwnership(application.designerId, designerId, 'You can only withdraw your own application');

    if (application.resumePublicId) {
      await this.cloudinary.deleteAsset(application.resumePublicId, 'raw');
    }

    await this.applicationRepo.deleteById(applicationId);
    await this.jobRepo.incrementCount(application.jobId.toString(), 'applicationsCount', -1);
  }

  async listMyApplications(
    designerId: string,
    query: ApplicationFeedQuery,
  ): Promise<CursorPaginatedResult<ApplicationDto>> {
    const { cursor, limit } = normalizeCursorPagination(query);
    const rows = await this.applicationRepo.listByDesigner(designerId, cursor, limit + 1);
    const page = buildCursorPage(
      rows,
      limit,
      (row) => row.createdAt.getTime(),
      (row) => row.id as string,
    );
    return {
      items: page.items.map((row) => toDto(row, null, false)),
      nextCursor: page.nextCursor,
      hasMore: page.hasMore,
    };
  }

  async listApplicants(
    recruiterId: string,
    jobId: string,
    status: ApplicationStatus | undefined,
    query: ApplicationFeedQuery,
  ): Promise<CursorPaginatedResult<ApplicationDto>> {
    const job = await this.requireJob(jobId);
    assertOwnership(job.recruiterId, recruiterId);

    const { cursor, limit } = normalizeCursorPagination(query);
    const rows = await this.applicationRepo.listByJob(jobId, status, cursor, limit + 1);
    const page = buildCursorPage(
      rows,
      limit,
      (row) => row.createdAt.getTime(),
      (row) => row.id as string,
    );

    const designers = await enrichDesigners(
      page.items.map((row) => row.designerId.toString()),
      this.profileRepo,
      this.userRepo,
    );

    return {
      items: page.items.map((row) =>
        toDto(row, designers.get(row.designerId.toString()) ?? UNKNOWN_DESIGNER, true),
      ),
      nextCursor: page.nextCursor,
      hasMore: page.hasMore,
    };
  }

  async getApplication(userId: string, applicationId: string): Promise<ApplicationDto> {
    const application = await this.requireApplication(applicationId);
    const isDesigner = application.designerId.toString() === userId;

    if (isDesigner) {
      return toDto(application, null, false);
    }

    const job = await this.requireJob(application.jobId.toString());
    assertOwnership(job.recruiterId, userId, 'You do not have access to this application');

    const designers = await enrichDesigners(
      [application.designerId.toString()],
      this.profileRepo,
      this.userRepo,
    );
    return toDto(application, designers.get(application.designerId.toString()) ?? UNKNOWN_DESIGNER, true);
  }

  async updateStatus(
    recruiterId: string,
    applicationId: string,
    dto: UpdateApplicationStatusDto,
  ): Promise<ApplicationDto> {
    const application = await this.requireApplication(applicationId);
    const job = await this.requireJob(application.jobId.toString());
    assertOwnership(job.recruiterId, recruiterId);

    const update: UpdateJobApplicationStatusInput = {
      ...(dto.status !== undefined && { status: dto.status }),
      ...(dto.interviewStatus !== undefined && { interviewStatus: dto.interviewStatus }),
      ...(dto.interviewAt !== undefined && { interviewAt: dto.interviewAt }),
      ...(dto.notes !== undefined && { notes: dto.notes }),
    };

    const updated = await this.applicationRepo.updateStatus(applicationId, update);
    if (!updated) {
      throw ApiError.notFound('Application not found');
    }

    if (dto.status && dto.status !== application.status) {
      if (dto.status === 'accepted') {
        emitAppEvent('recruiter.candidate_accepted_offer', {
          recruiterId: recruiterId,
          jobId: job.id as string,
          jobTitle: job.title,
          applicationId,
        });
      } else if (dto.status === 'interview_scheduled' || dto.status === 'offer_extended' || dto.status === 'rejected') {
        emitAppEvent('jobs.application_status_updated', {
          designerId: updated.designerId.toString(),
          jobId: job.id as string,
          jobTitle: job.title,
          applicationId,
          status: dto.status,
        });
      }
    }

    const designers = await enrichDesigners(
      [updated.designerId.toString()],
      this.profileRepo,
      this.userRepo,
    );
    return toDto(updated, designers.get(updated.designerId.toString()) ?? UNKNOWN_DESIGNER, true);
  }

  // ------------------------------------------------------------- helpers

  private async computeMatchScore(
    designerId: string,
    jobInput: ScoringJobInput,
  ): Promise<IApplicationMatchScore | null> {
    const profile = await this.profileRepo.findByUserId(designerId);
    if (!profile) {
      return null;
    }

    const projects = await this.portfolioProjectRepo.findAllByOwner(designerId);
    const designerInput = buildScoringDesignerInput(
      {
        skills: profile.skills,
        softwareSkills: profile.softwareSkills,
        hasEducation: profile.education.length > 0,
        experienceYears: computeExperienceYears(profile.experience),
      },
      projects,
    );

    const result = computeDeterministicScore({ job: jobInput, designer: designerInput });

    return {
      score: result.deterministicScore,
      explanation: buildMatchExplanation(result.matchedSkills, result.missingSkills, result.portfolioStrength),
      missingSkills: result.missingSkills,
      portfolioStrength: result.portfolioStrength,
      computedAt: new Date(),
    };
  }

  private async requireApplication(id: string): Promise<JobApplicationDocument> {
    const application = await this.applicationRepo.findById(id);
    if (!application) {
      throw ApiError.notFound('Application not found');
    }
    return application;
  }

  private async requireJob(jobId: string): Promise<JobDocument> {
    const job = await this.jobRepo.findById(jobId);
    if (!job) {
      throw ApiError.notFound('Job not found');
    }
    return job;
  }
}

export const jobApplicationService = new JobApplicationService();
