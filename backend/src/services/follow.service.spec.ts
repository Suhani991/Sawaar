import { describe, it, expect, vi } from 'vitest';
import { Types } from 'mongoose';
import { FollowService } from '@services/follow.service';
import type { IFollowRepository } from '@interfaces/follow-repository.interface';
import type { IProfileRepository } from '@interfaces/profile-repository.interface';
import type { IUserRepository } from '@interfaces/user-repository.interface';
import type { UserDocument } from '@models/user.model';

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
    findByUserIds: vi.fn().mockResolvedValue([]),
    searchDesignersAdvanced: vi.fn().mockResolvedValue([]),
    getSkillDistribution: vi.fn().mockResolvedValue([]),
    incrementViewsCount: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

function createMockUserRepo(overrides: Partial<IUserRepository> = {}): IUserRepository {
  return {
    create: vi.fn(),
    findById: vi.fn().mockResolvedValue({ id: new Types.ObjectId().toString() } as UserDocument),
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

const FOLLOWER_ID = new Types.ObjectId().toString();
const FOLLOWING_ID = new Types.ObjectId().toString();

describe('FollowService.toggleFollow', () => {
  it('creates a follow edge and increments both counters', async () => {
    const followRepo = createMockFollowRepo({ exists: vi.fn().mockResolvedValue(false), create: vi.fn().mockResolvedValue(true) });
    const profileRepo = createMockProfileRepo();
    const service = new FollowService(followRepo, profileRepo, createMockUserRepo());

    const result = await service.toggleFollow(FOLLOWER_ID, FOLLOWING_ID);

    expect(result).toEqual({ following: true });
    expect(profileRepo.incrementFollowingCount).toHaveBeenCalledWith(FOLLOWER_ID, 1);
    expect(profileRepo.incrementFollowersCount).toHaveBeenCalledWith(FOLLOWING_ID, 1);
  });

  it('removes a follow edge and decrements both counters', async () => {
    const followRepo = createMockFollowRepo({ exists: vi.fn().mockResolvedValue(true), remove: vi.fn().mockResolvedValue(true) });
    const profileRepo = createMockProfileRepo();
    const service = new FollowService(followRepo, profileRepo, createMockUserRepo());

    const result = await service.toggleFollow(FOLLOWER_ID, FOLLOWING_ID);

    expect(result).toEqual({ following: false });
    expect(profileRepo.incrementFollowingCount).toHaveBeenCalledWith(FOLLOWER_ID, -1);
    expect(profileRepo.incrementFollowersCount).toHaveBeenCalledWith(FOLLOWING_ID, -1);
  });

  it('rejects following yourself', async () => {
    const service = new FollowService(createMockFollowRepo(), createMockProfileRepo(), createMockUserRepo());

    await expect(service.toggleFollow(FOLLOWER_ID, FOLLOWER_ID)).rejects.toMatchObject({ statusCode: 400 });
  });

  it('rejects following a non-existent user', async () => {
    const userRepo = createMockUserRepo({ findById: vi.fn().mockResolvedValue(null) });
    const service = new FollowService(createMockFollowRepo(), createMockProfileRepo(), userRepo);

    await expect(service.toggleFollow(FOLLOWER_ID, FOLLOWING_ID)).rejects.toMatchObject({ statusCode: 404 });
  });

  it('does not double-adjust counters when the repo reports a no-op', async () => {
    const followRepo = createMockFollowRepo({ exists: vi.fn().mockResolvedValue(false), create: vi.fn().mockResolvedValue(false) });
    const profileRepo = createMockProfileRepo();
    const service = new FollowService(followRepo, profileRepo, createMockUserRepo());

    const result = await service.toggleFollow(FOLLOWER_ID, FOLLOWING_ID);

    expect(result).toEqual({ following: false });
    expect(profileRepo.incrementFollowingCount).not.toHaveBeenCalled();
    expect(profileRepo.incrementFollowersCount).not.toHaveBeenCalled();
  });
});

describe('FollowService.isFollowing / listFollowingIds', () => {
  it('delegates isFollowing to the repository', async () => {
    const followRepo = createMockFollowRepo({ exists: vi.fn().mockResolvedValue(true) });
    const service = new FollowService(followRepo, createMockProfileRepo(), createMockUserRepo());

    await expect(service.isFollowing(FOLLOWER_ID, FOLLOWING_ID)).resolves.toBe(true);
  });

  it('delegates listFollowingIds to the repository with a capped limit', async () => {
    const followRepo = createMockFollowRepo({ listFollowingIds: vi.fn().mockResolvedValue([FOLLOWING_ID]) });
    const service = new FollowService(followRepo, createMockProfileRepo(), createMockUserRepo());

    const result = await service.listFollowingIds(FOLLOWER_ID);

    expect(result).toEqual([FOLLOWING_ID]);
    expect(followRepo.listFollowingIds).toHaveBeenCalledWith(FOLLOWER_ID, expect.any(Number));
  });
});
