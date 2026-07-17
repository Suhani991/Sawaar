import { describe, it, expect, vi } from 'vitest';
import { JobService } from '@services/job.service';
import type { JobDocument } from '@models/job.model';
import type { ProfileDocument } from '@models/profile.model';
import type { IJobRepository } from '@interfaces/job-repository.interface';
import type { IProfileRepository } from '@interfaces/profile-repository.interface';

function createMockJobRepo(overrides: Partial<IJobRepository> = {}): IJobRepository {
  return {
    create: vi.fn(),
    findById: vi.fn(),
    updateById: vi.fn(),
    deleteById: vi.fn(),
    listByRecruiter: vi.fn(),
    listPublic: vi.fn(),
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
    const service = new JobService(jobRepo, profileRepo);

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
    const service = new JobService(jobRepo, profileRepo);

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
    const service = new JobService(createMockJobRepo(), createMockProfileRepo());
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
    const service = new JobService(jobRepo, createMockProfileRepo());

    await expect(
      service.updateJob('someone-else', 'job-1', { title: 'Hijacked' }),
    ).rejects.toMatchObject({ statusCode: 403 });
    expect(jobRepo.updateById).not.toHaveBeenCalled();
  });

  it('rejects a delete from a non-owner with 403', async () => {
    const jobRepo = createMockJobRepo({ findById: vi.fn().mockResolvedValue(fakeJob()) });
    const service = new JobService(jobRepo, createMockProfileRepo());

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
    const service = new JobService(jobRepo, createMockProfileRepo());

    await service.updateJob(recruiterId, 'job-1', { title: 'Updated' });
    expect(jobRepo.updateById).toHaveBeenCalledWith('job-1', { title: 'Updated' });

    await service.deleteJob(recruiterId, 'job-1');
    expect(jobRepo.deleteById).toHaveBeenCalledWith('job-1');
  });

  it('404s when the job does not exist', async () => {
    const jobRepo = createMockJobRepo({ findById: vi.fn().mockResolvedValue(null) });
    const service = new JobService(jobRepo, createMockProfileRepo());

    await expect(service.getJob('missing')).rejects.toMatchObject({ statusCode: 404 });
  });
});
