import { describe, it, expect, vi } from 'vitest';
import { Types } from 'mongoose';
import { JobApplicationService } from '@services/job-application.service';
import type {
  IJobApplicationRepository,
  CreateJobApplicationInput,
} from '@interfaces/job-application-repository.interface';
import type { IJobRepository } from '@interfaces/job-repository.interface';
import type { IProfileRepository } from '@interfaces/profile-repository.interface';
import type { IPortfolioProjectRepository } from '@interfaces/portfolio-project-repository.interface';
import type { IUserRepository } from '@interfaces/user-repository.interface';
import type { ICloudinaryService } from '@interfaces/cloudinary-service.interface';
import type { JobDocument } from '@models/job.model';
import type { JobApplicationDocument } from '@models/job-application.model';
import type { ProfileDocument } from '@models/profile.model';
import type { UserDocument } from '@models/user.model';

function createMockApplicationRepo(
  overrides: Partial<IJobApplicationRepository> = {},
): IJobApplicationRepository {
  return {
    create: vi.fn(),
    findById: vi.fn(),
    findByJobAndDesigner: vi.fn().mockResolvedValue(null),
    updateStatus: vi.fn(),
    deleteById: vi.fn(),
    listByDesigner: vi.fn().mockResolvedValue([]),
    listByJob: vi.fn().mockResolvedValue([]),
    countByJob: vi.fn().mockResolvedValue(0),
    listByJobIds: vi.fn().mockResolvedValue([]),
    countByJobIds: vi.fn().mockResolvedValue(0),
    countByJobIdsAndStatus: vi.fn().mockResolvedValue(0),
    countByStatusForJobs: vi.fn(),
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

function createMockProfileRepo(overrides: Partial<IProfileRepository> = {}): IProfileRepository {
  return {
    create: vi.fn(),
    findByUserId: vi.fn().mockResolvedValue(null),
    updateByUserId: vi.fn(),
    deleteByUserId: vi.fn(),
    setPhoto: vi.fn(),
    setCover: vi.fn(),
    incrementPortfolioProjectsCount: vi.fn(),
    incrementFollowersCount: vi.fn(),
    incrementFollowingCount: vi.fn(),
    search: vi.fn(),
    findCandidatesBySkills: vi.fn(),
    findByUserIds: vi.fn().mockResolvedValue([]),
    searchDesignersAdvanced: vi.fn().mockResolvedValue([]),
    getSkillDistribution: vi.fn().mockResolvedValue([]),
    incrementViewsCount: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

function createMockProjectRepo(
  overrides: Partial<IPortfolioProjectRepository> = {},
): IPortfolioProjectRepository {
  return {
    create: vi.fn(),
    findById: vi.fn().mockResolvedValue(null),
    updateById: vi.fn(),
    deleteById: vi.fn(),
    incrementMediaCount: vi.fn(),
    incrementEngagementCount: vi.fn(),
    setThumbnail: vi.fn(),
    updateAggregateAiTags: vi.fn(),
    updateLatestTrendScore: vi.fn(),
    listByOwner: vi.fn(),
    listPublic: vi.fn(),
    findAllByOwner: vi.fn().mockResolvedValue([]),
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

function createMockUserRepo(overrides: Partial<IUserRepository> = {}): IUserRepository {
  return {
    create: vi.fn(),
    findById: vi.fn(),
    findByEmailWithSecrets: vi.fn(),
    findByEmail: vi.fn(),
    findByUsername: vi.fn(),
    findByIds: vi.fn().mockResolvedValue([]),
    setRefreshTokenHash: vi.fn(),
    findByRefreshTokenHash: vi.fn(),
    setPasswordResetToken: vi.fn(),
    findByPasswordResetTokenHash: vi.fn(),
    clearPasswordResetToken: vi.fn(),
    updatePasswordHash: vi.fn(),
    setEmailVerificationToken: vi.fn(),
    findByEmailVerificationTokenHash: vi.fn(),
    markEmailVerified: vi.fn(),
    updateLastLoginAt: vi.fn(),
    countCreatedBetween: vi.fn().mockResolvedValue(0),
    listAdmin: vi.fn().mockResolvedValue({ items: [], totalItems: 0 }),
    setSuspended: vi.fn().mockResolvedValue(null),
    setRole: vi.fn().mockResolvedValue(null),
    setVerified: vi.fn().mockResolvedValue(null),
    deleteById: vi.fn().mockResolvedValue(undefined),
    count: vi.fn().mockResolvedValue(0),
    countActiveSince: vi.fn().mockResolvedValue(0),
    ...overrides,
  };
}

function createMockCloudinary(overrides: Partial<ICloudinaryService> = {}): ICloudinaryService {
  return {
    uploadImage: vi.fn(),
    uploadVideo: vi.fn(),
    uploadRaw: vi.fn().mockResolvedValue({ url: 'https://cdn/resume.pdf', publicId: 'resume-1', bytes: 100, format: 'pdf' }),
    deleteAsset: vi.fn(),
    getVideoThumbnailUrl: vi.fn(),
    ...overrides,
  };
}

const RECRUITER_ID = new Types.ObjectId().toString();
const DESIGNER_ID = new Types.ObjectId().toString();
const OTHER_DESIGNER_ID = new Types.ObjectId().toString();
const JOB_ID = new Types.ObjectId().toString();
const APPLICATION_ID = new Types.ObjectId().toString();
const PROJECT_ID = new Types.ObjectId().toString();

function makeJob(overrides: Partial<JobDocument> = {}): JobDocument {
  return {
    id: JOB_ID,
    _id: new Types.ObjectId(JOB_ID),
    recruiterId: new Types.ObjectId(RECRUITER_ID),
    title: 'Senior Pattern Maker',
    status: 'open',
    requiredSkills: ['Pattern Making'],
    preferredSkills: [],
    category: 'Womenswear',
    experienceLevel: null,
    ...overrides,
  } as JobDocument;
}

function makeApplication(overrides: Partial<JobApplicationDocument> = {}): JobApplicationDocument {
  return {
    id: APPLICATION_ID,
    jobId: new Types.ObjectId(JOB_ID),
    designerId: new Types.ObjectId(DESIGNER_ID),
    coverNote: null,
    resumeUrl: null,
    resumePublicId: null,
    attachedPortfolioProjectId: null,
    matchScore: null,
    status: 'applied',
    interviewStatus: 'not_scheduled',
    interviewAt: null,
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  } as JobApplicationDocument;
}

function makeProfile(overrides: Partial<ProfileDocument> = {}): ProfileDocument {
  return {
    userId: new Types.ObjectId(DESIGNER_ID),
    displayName: 'Aria Chen',
    headline: null,
    photoUrl: null,
    skills: ['Pattern Making'],
    softwareSkills: [],
    experience: [],
    education: [],
    ...overrides,
  } as ProfileDocument;
}

function makeUser(overrides: Partial<UserDocument> = {}): UserDocument {
  return { id: DESIGNER_ID, username: 'ariachen', ...overrides } as UserDocument;
}

function buildService(opts: {
  applicationRepo?: IJobApplicationRepository;
  jobRepo?: IJobRepository;
  profileRepo?: IProfileRepository;
  projectRepo?: IPortfolioProjectRepository;
  userRepo?: IUserRepository;
  cloudinary?: ICloudinaryService;
} = {}) {
  return new JobApplicationService(
    opts.applicationRepo ?? createMockApplicationRepo(),
    opts.jobRepo ?? createMockJobRepo({ findById: vi.fn().mockResolvedValue(makeJob()) }),
    opts.profileRepo ?? createMockProfileRepo({ findByUserId: vi.fn().mockResolvedValue(makeProfile()) }),
    opts.projectRepo ?? createMockProjectRepo(),
    opts.userRepo ?? createMockUserRepo({ findByIds: vi.fn().mockResolvedValue([makeUser()]) }),
    opts.cloudinary ?? createMockCloudinary(),
  );
}

describe('JobApplicationService.apply', () => {
  it('creates an application, computes a deterministic match score, and increments the job counter', async () => {
    const jobRepo = createMockJobRepo({ findById: vi.fn().mockResolvedValue(makeJob()) });
    const applicationRepo = createMockApplicationRepo({
      create: vi.fn().mockImplementation(async (input: CreateJobApplicationInput) => makeApplication(input as never)),
    });
    const service = buildService({ jobRepo, applicationRepo });

    const dto = await service.apply(DESIGNER_ID, JOB_ID, { coverNote: 'I would love to join.' });

    expect(applicationRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({ coverNote: 'I would love to join.' }),
    );
    expect(jobRepo.incrementCount).toHaveBeenCalledWith(JOB_ID, 'applicationsCount', 1);
    expect(dto.matchScore).not.toBeNull();
    expect(dto.matchScore?.score).toBeGreaterThan(0);
  });

  it('rejects applying to a job that is not open', async () => {
    const jobRepo = createMockJobRepo({ findById: vi.fn().mockResolvedValue(makeJob({ status: 'closed' })) });
    const service = buildService({ jobRepo });

    await expect(service.apply(DESIGNER_ID, JOB_ID, {})).rejects.toMatchObject({ statusCode: 404 });
  });

  it('rejects a duplicate application from the same designer', async () => {
    const applicationRepo = createMockApplicationRepo({
      findByJobAndDesigner: vi.fn().mockResolvedValue(makeApplication()),
    });
    const service = buildService({ applicationRepo });

    await expect(service.apply(DESIGNER_ID, JOB_ID, {})).rejects.toMatchObject({ statusCode: 409 });
  });

  it('rejects attaching a portfolio project the designer does not own', async () => {
    const projectRepo = createMockProjectRepo({
      findById: vi.fn().mockResolvedValue({ id: PROJECT_ID, ownerId: new Types.ObjectId(OTHER_DESIGNER_ID) }),
    });
    const service = buildService({ projectRepo });

    await expect(
      service.apply(DESIGNER_ID, JOB_ID, { attachedPortfolioProjectId: PROJECT_ID }),
    ).rejects.toMatchObject({ statusCode: 403 });
  });

  it('uploads a resume via cloudinary raw upload when a file is provided', async () => {
    const cloudinary = createMockCloudinary();
    const applicationRepo = createMockApplicationRepo({
      create: vi.fn().mockImplementation(async (input: CreateJobApplicationInput) => makeApplication(input as never)),
    });
    const service = buildService({ cloudinary, applicationRepo });
    const file = { mimetype: 'application/pdf', size: 1000, buffer: Buffer.from('x') } as Express.Multer.File;

    await service.apply(DESIGNER_ID, JOB_ID, {}, file);

    expect(cloudinary.uploadRaw).toHaveBeenCalled();
    expect(applicationRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({ resumeUrl: 'https://cdn/resume.pdf', resumePublicId: 'resume-1' }),
    );
  });

  it('rejects a non-PDF resume file', async () => {
    const service = buildService();
    const file = { mimetype: 'image/jpeg', size: 1000, buffer: Buffer.from('x') } as Express.Multer.File;

    await expect(service.apply(DESIGNER_ID, JOB_ID, {}, file)).rejects.toMatchObject({ statusCode: 400 });
  });
});

describe('JobApplicationService.withdraw', () => {
  it('deletes the application, its resume asset, and decrements the job counter', async () => {
    const application = makeApplication({ resumePublicId: 'resume-1' });
    const applicationRepo = createMockApplicationRepo({ findById: vi.fn().mockResolvedValue(application) });
    const jobRepo = createMockJobRepo();
    const cloudinary = createMockCloudinary();
    const service = buildService({ applicationRepo, jobRepo, cloudinary });

    await service.withdraw(DESIGNER_ID, APPLICATION_ID);

    expect(cloudinary.deleteAsset).toHaveBeenCalledWith('resume-1', 'raw');
    expect(applicationRepo.deleteById).toHaveBeenCalledWith(APPLICATION_ID);
    expect(jobRepo.incrementCount).toHaveBeenCalledWith(JOB_ID, 'applicationsCount', -1);
  });

  it('rejects withdrawing another designer\'s application', async () => {
    const applicationRepo = createMockApplicationRepo({ findById: vi.fn().mockResolvedValue(makeApplication()) });
    const service = buildService({ applicationRepo });

    await expect(service.withdraw(OTHER_DESIGNER_ID, APPLICATION_ID)).rejects.toMatchObject({ statusCode: 403 });
  });
});

describe('JobApplicationService.listApplicants', () => {
  it('rejects a non-owning recruiter', async () => {
    const jobRepo = createMockJobRepo({ findById: vi.fn().mockResolvedValue(makeJob()) });
    const service = buildService({ jobRepo });

    await expect(
      service.listApplicants(OTHER_DESIGNER_ID, JOB_ID, undefined, {}),
    ).rejects.toMatchObject({ statusCode: 403 });
  });

  it('enriches applicants with designer summaries and includes recruiter-private notes', async () => {
    const application = makeApplication({ notes: 'Strong portfolio' });
    const applicationRepo = createMockApplicationRepo({ listByJob: vi.fn().mockResolvedValue([application]) });
    const profileRepo = createMockProfileRepo({ findByUserIds: vi.fn().mockResolvedValue([makeProfile()]) });
    const userRepo = createMockUserRepo({ findByIds: vi.fn().mockResolvedValue([makeUser()]) });
    const service = buildService({ applicationRepo, profileRepo, userRepo });

    const result = await service.listApplicants(RECRUITER_ID, JOB_ID, undefined, {});

    expect(result.items[0].designer?.displayName).toBe('Aria Chen');
    expect(result.items[0].notes).toBe('Strong portfolio');
  });
});

describe('JobApplicationService.updateStatus', () => {
  it('moves an application to a new pipeline stage', async () => {
    const application = makeApplication();
    const applicationRepo = createMockApplicationRepo({
      findById: vi.fn().mockResolvedValue(application),
      updateStatus: vi.fn().mockResolvedValue(makeApplication({ status: 'shortlisted' })),
    });
    const service = buildService({ applicationRepo });

    const dto = await service.updateStatus(RECRUITER_ID, APPLICATION_ID, { status: 'shortlisted' });

    expect(dto.status).toBe('shortlisted');
    expect(applicationRepo.updateStatus).toHaveBeenCalledWith(APPLICATION_ID, { status: 'shortlisted' });
  });

  it('rejects a non-owning recruiter moving a candidate', async () => {
    const applicationRepo = createMockApplicationRepo({ findById: vi.fn().mockResolvedValue(makeApplication()) });
    const jobRepo = createMockJobRepo({ findById: vi.fn().mockResolvedValue(makeJob()) });
    const service = buildService({ applicationRepo, jobRepo });

    await expect(
      service.updateStatus(OTHER_DESIGNER_ID, APPLICATION_ID, { status: 'rejected' }),
    ).rejects.toMatchObject({ statusCode: 403 });
  });
});

describe('JobApplicationService.getApplication', () => {
  it('hides notes from the designer viewing their own application', async () => {
    const application = makeApplication({ notes: 'Recruiter-only note' });
    const applicationRepo = createMockApplicationRepo({ findById: vi.fn().mockResolvedValue(application) });
    const service = buildService({ applicationRepo });

    const dto = await service.getApplication(DESIGNER_ID, APPLICATION_ID);

    expect(dto.notes).toBeNull();
  });

  it('rejects a recruiter who does not own the job', async () => {
    const applicationRepo = createMockApplicationRepo({ findById: vi.fn().mockResolvedValue(makeApplication()) });
    const jobRepo = createMockJobRepo({ findById: vi.fn().mockResolvedValue(makeJob()) });
    const service = buildService({ applicationRepo, jobRepo });

    await expect(service.getApplication(OTHER_DESIGNER_ID, APPLICATION_ID)).rejects.toMatchObject({
      statusCode: 403,
    });
  });
});
