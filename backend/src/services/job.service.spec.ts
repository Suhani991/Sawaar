import { describe, it, expect, vi } from 'vitest';
import { JobService } from '@services/job.service';
import type { JobDocument } from '@models/job.model';
import type { ProfileDocument } from '@models/profile.model';
import type { IJobRepository } from '@interfaces/job-repository.interface';
import type { IProfileRepository } from '@interfaces/profile-repository.interface';
import type { IBookmarkRepository } from '@interfaces/bookmark-repository.interface';
import type { IFollowRepository } from '@interfaces/follow-repository.interface';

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
    findByUserId: vi.fn(),
    updateByUserId: vi.fn(),
    deleteByUserId: vi.fn(),
    setPhoto: vi.fn(),
    setCover: vi.fn(),
    incrementPortfolioProjectsCount: vi.fn(),
    incrementFollowersCount: vi.fn(),
    incrementFollowingCount: vi.fn(),
    search: vi.fn(),
    findCandidatesBySkills: vi.fn(),
    findByUserIds: vi.fn(),
    searchDesignersAdvanced: vi.fn().mockResolvedValue([]),
    getSkillDistribution: vi.fn().mockResolvedValue([]),
    incrementViewsCount: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

function createMockBookmarkRepo(overrides: Partial<IBookmarkRepository> = {}): IBookmarkRepository {
  return {
    create: vi.fn().mockResolvedValue(true),
    remove: vi.fn().mockResolvedValue(true),
    exists: vi.fn().mockResolvedValue(false),
    findBookmarkedTargetIds: vi.fn().mockResolvedValue(new Set()),
    listByUser: vi.fn().mockResolvedValue([]),
    ...overrides,
  };
}

function createMockFollowRepo(overrides: Partial<IFollowRepository> = {}): IFollowRepository {
  return {
    create: vi.fn().mockResolvedValue(true),
    remove: vi.fn().mockResolvedValue(true),
    exists: vi.fn().mockResolvedValue(false),
    listFollowingIds: vi.fn().mockResolvedValue([]),
    listFollowerIds: vi.fn().mockResolvedValue([]),
    ...overrides,
  };
}

const recruiterId = 'recruiter-1';

function fakeJob(overrides: Partial<JobDocument> = {}): JobDocument {
  return {
    id: 'job-1',
    recruiterId,
    title: 'Senior Designer',
    companyName: 'Acme Fashion',
    description: 'A great role',
    category: 'Luxury Fashion',
    requiredSkills: ['Pattern Making'],
    preferredSkills: [],
    experienceLevel: 'mid',
    location: null,
    type: 'full-time',
    salaryRange: null,
    deadline: null,
    status: 'open',
    applicationsCount: 0,
    viewsCount: 0,
    bookmarksCount: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  } as unknown as JobDocument;
}

describe('JobService.createJob', () => {
  it('defaults companyName from the recruiter profile when not provided', async () => {
    const jobRepo = createMockJobRepo({ create: vi.fn().mockImplementation((input) => fakeJob(input)) });
    const profileRepo = createMockProfileRepo({
      findByUserId: vi.fn().mockResolvedValue({ company: { name: 'Profile Co' } } as ProfileDocument),
    });
    const service = new JobService(jobRepo, profileRepo, createMockBookmarkRepo());

    await service.createJob(recruiterId, {
      title: 'Senior Designer',
      description: 'desc',
      category: 'Luxury Fashion',
      type: 'full-time',
    });

    expect(jobRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({ companyName: 'Profile Co', recruiterId }),
    );
  });

  it('lets an explicit companyName override the profile default', async () => {
    const jobRepo = createMockJobRepo({ create: vi.fn().mockImplementation((input) => fakeJob(input)) });
    const profileRepo = createMockProfileRepo({
      findByUserId: vi.fn().mockResolvedValue({ company: { name: 'Profile Co' } } as ProfileDocument),
    });
    const service = new JobService(jobRepo, profileRepo, createMockBookmarkRepo());

    await service.createJob(recruiterId, {
      title: 'Senior Designer',
      description: 'desc',
      category: 'Luxury Fashion',
      type: 'full-time',
      companyName: 'Override Co',
    });

    expect(jobRepo.create).toHaveBeenCalledWith(expect.objectContaining({ companyName: 'Override Co' }));
    expect(profileRepo.findByUserId).not.toHaveBeenCalled();
  });

  it('rejects a deadline that is not in the future', async () => {
    const service = new JobService(createMockJobRepo(), createMockProfileRepo(), createMockBookmarkRepo());
    await expect(
      service.createJob(recruiterId, {
        title: 'Senior Designer',
        description: 'desc',
        category: 'Luxury Fashion',
        type: 'full-time',
        deadline: new Date('2000-01-01'),
      }),
    ).rejects.toMatchObject({ statusCode: 400 });
  });
});

describe('JobService.updateJob / deleteJob (ownership)', () => {
  it('rejects an update from a non-owner with 403', async () => {
    const jobRepo = createMockJobRepo({ findById: vi.fn().mockResolvedValue(fakeJob()) });
    const service = new JobService(jobRepo, createMockProfileRepo(), createMockBookmarkRepo());

    await expect(
      service.updateJob('someone-else', 'job-1', { title: 'Hijacked' }),
    ).rejects.toMatchObject({ statusCode: 403 });
    expect(jobRepo.updateById).not.toHaveBeenCalled();
  });

  it('rejects a delete from a non-owner with 403', async () => {
    const jobRepo = createMockJobRepo({ findById: vi.fn().mockResolvedValue(fakeJob()) });
    const service = new JobService(jobRepo, createMockProfileRepo(), createMockBookmarkRepo());

    await expect(service.deleteJob('someone-else', 'job-1')).rejects.toMatchObject({
      statusCode: 403,
    });
    expect(jobRepo.deleteById).not.toHaveBeenCalled();
  });

  it('allows the owner to update and delete', async () => {
    const jobRepo = createMockJobRepo({
      findById: vi.fn().mockResolvedValue(fakeJob()),
      updateById: vi.fn().mockResolvedValue(fakeJob({ title: 'Updated' })),
    });
    const service = new JobService(jobRepo, createMockProfileRepo(), createMockBookmarkRepo());

    await service.updateJob(recruiterId, 'job-1', { title: 'Updated' });
    expect(jobRepo.updateById).toHaveBeenCalledWith('job-1', { title: 'Updated' });

    await service.deleteJob(recruiterId, 'job-1');
    expect(jobRepo.deleteById).toHaveBeenCalledWith('job-1');
  });

  it('404s when the job does not exist', async () => {
    const jobRepo = createMockJobRepo({ findById: vi.fn().mockResolvedValue(null) });
    const service = new JobService(jobRepo, createMockProfileRepo(), createMockBookmarkRepo());

    await expect(service.getJob('missing')).rejects.toMatchObject({ statusCode: 404 });
  });
});

describe('JobService.getJob', () => {
  it('increments the view count for a non-owner viewer and does not for the recruiter', async () => {
    const jobRepo = createMockJobRepo({ findById: vi.fn().mockResolvedValue(fakeJob()) });
    const service = new JobService(jobRepo, createMockProfileRepo(), createMockBookmarkRepo());

    await service.getJob('job-1', 'some-designer');
    expect(jobRepo.incrementCount).toHaveBeenCalledWith('job-1', 'viewsCount', 1);

    jobRepo.incrementCount = vi.fn();
    await service.getJob('job-1', recruiterId);
    expect(jobRepo.incrementCount).not.toHaveBeenCalled();
  });

  it('reports bookmarkedByMe for a viewer who has bookmarked the job, false for an anonymous viewer', async () => {
    const jobRepo = createMockJobRepo({ findById: vi.fn().mockResolvedValue(fakeJob()) });
    const bookmarkRepo = createMockBookmarkRepo({ exists: vi.fn().mockResolvedValue(true) });
    const service = new JobService(jobRepo, createMockProfileRepo(), bookmarkRepo);

    const dto = await service.getJob('job-1', 'some-designer');
    expect(dto.bookmarkedByMe).toBe(true);

    const anonDto = await service.getJob('job-1');
    expect(anonDto.bookmarkedByMe).toBe(false);
  });
});

describe('JobService publish/unpublish/archive/duplicate', () => {
  it('publishes a draft job', async () => {
    const jobRepo = createMockJobRepo({
      findById: vi.fn().mockResolvedValue(fakeJob({ status: 'draft' })),
      setStatus: vi.fn().mockResolvedValue(fakeJob({ status: 'open' })),
    });
    const service = new JobService(jobRepo, createMockProfileRepo(), createMockBookmarkRepo(), createMockFollowRepo());

    const dto = await service.publishJob(recruiterId, 'job-1');
    expect(dto.status).toBe('open');
    expect(jobRepo.setStatus).toHaveBeenCalledWith('job-1', 'open');
  });

  it('rejects publishing a job that is not a draft', async () => {
    const jobRepo = createMockJobRepo({ findById: vi.fn().mockResolvedValue(fakeJob({ status: 'open' })) });
    const service = new JobService(jobRepo, createMockProfileRepo(), createMockBookmarkRepo());

    await expect(service.publishJob(recruiterId, 'job-1')).rejects.toMatchObject({ statusCode: 400 });
  });

  it('unpublishes an open job back to draft', async () => {
    const jobRepo = createMockJobRepo({
      findById: vi.fn().mockResolvedValue(fakeJob({ status: 'open' })),
      setStatus: vi.fn().mockResolvedValue(fakeJob({ status: 'draft' })),
    });
    const service = new JobService(jobRepo, createMockProfileRepo(), createMockBookmarkRepo());

    const dto = await service.unpublishJob(recruiterId, 'job-1');
    expect(dto.status).toBe('draft');
  });

  it('rejects a non-owner archiving a job', async () => {
    const jobRepo = createMockJobRepo({ findById: vi.fn().mockResolvedValue(fakeJob()) });
    const service = new JobService(jobRepo, createMockProfileRepo(), createMockBookmarkRepo());

    await expect(service.archiveJob('someone-else', 'job-1')).rejects.toMatchObject({ statusCode: 403 });
  });

  it('archives a job regardless of its current status', async () => {
    const jobRepo = createMockJobRepo({
      findById: vi.fn().mockResolvedValue(fakeJob({ status: 'closed' })),
      setStatus: vi.fn().mockResolvedValue(fakeJob({ status: 'archived' })),
    });
    const service = new JobService(jobRepo, createMockProfileRepo(), createMockBookmarkRepo());

    const dto = await service.archiveJob(recruiterId, 'job-1');
    expect(dto.status).toBe('archived');
  });

  it('duplicates a job into a new draft, resetting engagement counters', async () => {
    const jobRepo = createMockJobRepo({
      findById: vi.fn().mockResolvedValue(fakeJob({ applicationsCount: 5, viewsCount: 20 })),
      create: vi.fn().mockImplementation((input) => fakeJob(input)),
    });
    const service = new JobService(jobRepo, createMockProfileRepo(), createMockBookmarkRepo());

    const dto = await service.duplicateJob(recruiterId, 'job-1');

    expect(jobRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Senior Designer (Copy)', status: 'draft' }),
    );
    expect(dto.applicationsCount).toBe(0);
    expect(dto.viewsCount).toBe(0);
  });

  it('rejects a non-owner duplicating a job', async () => {
    const jobRepo = createMockJobRepo({ findById: vi.fn().mockResolvedValue(fakeJob()) });
    const service = new JobService(jobRepo, createMockProfileRepo(), createMockBookmarkRepo());

    await expect(service.duplicateJob('someone-else', 'job-1')).rejects.toMatchObject({ statusCode: 403 });
  });
});
