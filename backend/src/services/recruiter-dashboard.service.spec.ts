import { describe, it, expect, vi } from 'vitest';
import { Types } from 'mongoose';
import { RecruiterDashboardService } from '@services/recruiter-dashboard.service';
import type { IJobApplicationRepository } from '@interfaces/job-application-repository.interface';
import type { IJobRepository } from '@interfaces/job-repository.interface';
import type { IJobRecommendationRepository } from '@interfaces/job-recommendation-repository.interface';
import type { JobDocument } from '@models/job.model';
import type { JobApplicationDocument } from '@models/job-application.model';

function createMockApplicationRepo(
  overrides: Partial<IJobApplicationRepository> = {},
): IJobApplicationRepository {
  return {
    create: vi.fn(),
    findById: vi.fn(),
    findByJobAndDesigner: vi.fn(),
    updateStatus: vi.fn(),
    deleteById: vi.fn(),
    listByDesigner: vi.fn().mockResolvedValue([]),
    listByJob: vi.fn().mockResolvedValue([]),
    countByJob: vi.fn().mockResolvedValue(0),
    listByJobIds: vi.fn().mockResolvedValue([]),
    countByJobIds: vi.fn().mockResolvedValue(0),
    countByJobIdsAndStatus: vi.fn().mockResolvedValue(0),
    countByStatusForJobs: vi.fn().mockResolvedValue({
      applied: 1,
      under_review: 0,
      shortlisted: 2,
      interview_scheduled: 0,
      offer_extended: 0,
      accepted: 0,
      rejected: 0,
    }),
    topApplicantsForJobs: vi.fn().mockResolvedValue([]),
    averageMatchScoreForJobs: vi.fn().mockResolvedValue(null),
    countByDesigner: vi.fn().mockResolvedValue(0),
    countByStatusForDesigner: vi.fn().mockResolvedValue({ applied: 0, under_review: 0, shortlisted: 0, interview_scheduled: 0, offer_extended: 0, accepted: 0, rejected: 0 }),
    countAll: vi.fn().mockResolvedValue(0),
    ...overrides,
  };
}

function createMockJobRepo(overrides: Partial<IJobRepository> = {}): IJobRepository {
  return {
    create: vi.fn(),
    findById: vi.fn(),
    updateById: vi.fn(),
    deleteById: vi.fn(),
    listByRecruiter: vi.fn(),
    listAllByRecruiter: vi.fn().mockResolvedValue([]),
    listPublic: vi.fn(),
    incrementCount: vi.fn(),
    setStatus: vi.fn(),
    listAdmin: vi.fn().mockResolvedValue({ items: [], totalItems: 0 }),
    count: vi.fn().mockResolvedValue(0),
    ...overrides,
  };
}

function createMockRecommendationRepo(
  overrides: Partial<IJobRecommendationRepository> = {},
): IJobRecommendationRepository {
  return {
    upsert: vi.fn(),
    findById: vi.fn(),
    existsFreshByJob: vi.fn(),
    countFreshByJobs: vi.fn().mockResolvedValue(0),
    listByJob: vi.fn(),
    listByDesigner: vi.fn().mockResolvedValue([]),
    countAll: vi.fn().mockResolvedValue(0),
    ...overrides,
  };
}

const RECRUITER_ID = new Types.ObjectId().toString();

function makeJob(overrides: Partial<JobDocument> = {}): JobDocument {
  return {
    id: new Types.ObjectId().toString(),
    recruiterId: new Types.ObjectId(RECRUITER_ID),
    title: 'Senior Designer',
    status: 'open',
    ...overrides,
  } as JobDocument;
}

function makeApplication(overrides: Partial<JobApplicationDocument> = {}): JobApplicationDocument {
  return {
    id: new Types.ObjectId().toString(),
    jobId: new Types.ObjectId(),
    designerId: new Types.ObjectId(),
    status: 'applied',
    createdAt: new Date(),
    ...overrides,
  } as JobApplicationDocument;
}

describe('RecruiterDashboardService.getDashboard', () => {
  it('breaks jobs down by status', async () => {
    const jobRepo = createMockJobRepo({
      listAllByRecruiter: vi.fn().mockResolvedValue([
        makeJob({ status: 'open' }),
        makeJob({ status: 'open' }),
        makeJob({ status: 'closed' }),
        makeJob({ status: 'draft' }),
        makeJob({ status: 'archived' }),
      ]),
    });
    const service = new RecruiterDashboardService(jobRepo, createMockApplicationRepo(), createMockRecommendationRepo());

    const dashboard = await service.getDashboard(RECRUITER_ID);

    expect(dashboard).toMatchObject({ openJobs: 2, closedJobs: 1, draftJobs: 1, archivedJobs: 1 });
  });

  it('surfaces the shortlisted count from the pipeline breakdown', async () => {
    const applicationRepo = createMockApplicationRepo();
    const service = new RecruiterDashboardService(createMockJobRepo(), applicationRepo, createMockRecommendationRepo());

    const dashboard = await service.getDashboard(RECRUITER_ID);

    expect(dashboard.shortlistedCandidates).toBe(2);
    expect(dashboard.applicationPipeline.shortlisted).toBe(2);
  });

  it('enriches recent activity with the job title', async () => {
    const job = makeJob({ title: 'Lead Pattern Maker' });
    const jobRepo = createMockJobRepo({ listAllByRecruiter: vi.fn().mockResolvedValue([job]) });
    const applicationRepo = createMockApplicationRepo({
      listByJobIds: vi.fn().mockResolvedValue([makeApplication({ jobId: new Types.ObjectId(job.id as string) })]),
    });
    const service = new RecruiterDashboardService(jobRepo, applicationRepo, createMockRecommendationRepo());

    const dashboard = await service.getDashboard(RECRUITER_ID);

    expect(dashboard.recentActivity[0].jobTitle).toBe('Lead Pattern Maker');
  });

  it('reports the count of fresh AI-recommended designers across every job', async () => {
    const recommendationRepo = createMockRecommendationRepo({ countFreshByJobs: vi.fn().mockResolvedValue(4) });
    const service = new RecruiterDashboardService(createMockJobRepo(), createMockApplicationRepo(), recommendationRepo);

    const dashboard = await service.getDashboard(RECRUITER_ID);

    expect(dashboard.recommendedDesigners).toBe(4);
  });
});
