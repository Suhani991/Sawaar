import { describe, it, expect, vi } from 'vitest';
import { ProfileService } from '@services/profile.service';
import type { UserDocument } from '@models/user.model';
import type { ProfileDocument } from '@models/profile.model';
import type { IUserRepository } from '@interfaces/user-repository.interface';
import type { IProfileRepository } from '@interfaces/profile-repository.interface';
import type { ICloudinaryService } from '@interfaces/cloudinary-service.interface';
import { UserRole } from '@sawaar/shared';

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

function createMockCloudinary(overrides: Partial<ICloudinaryService> = {}): ICloudinaryService {
  return {
    uploadImage: vi.fn(),
    uploadVideo: vi.fn(),
    uploadRaw: vi.fn(),
    deleteAsset: vi.fn(),
    getVideoThumbnailUrl: vi.fn(),
    ...overrides,
  };
}

const fakeUser = {
  id: 'user-1',
  _id: 'user-1',
  username: 'ada_lovelace',
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  role: UserRole.DESIGNER,
  isSuspended: false,
} as unknown as UserDocument;

const fakeProfile = {
  id: 'profile-1',
  userId: 'user-1',
  profileType: 'designer',
  displayName: 'Ada Lovelace',
  headline: null,
  bio: null,
  phone: null,
  photoUrl: null,
  photoPublicId: null,
  coverUrl: null,
  coverPublicId: null,
  skills: [],
  softwareSkills: [],
  experience: [],
  education: [],
  socialLinks: {},
  location: null,
  company: null,
  followersCount: 0,
  followingCount: 0,
  portfolioProjectsCount: 0,
  createdAt: new Date(),
} as unknown as ProfileDocument;

describe('ProfileService.createProfile', () => {
  it('creates a profile when none exists yet', async () => {
    const profileRepo = createMockProfileRepo({
      findByUserId: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockResolvedValue(fakeProfile),
    });
    const userRepo = createMockUserRepo({ findById: vi.fn().mockResolvedValue(fakeUser) });
    const service = new ProfileService(userRepo, profileRepo, createMockCloudinary());

    const result = await service.createProfile('user-1', {
      profileType: 'designer',
      displayName: 'Ada Lovelace',
    });

    expect(result.displayName).toBe('Ada Lovelace');
    expect(profileRepo.create).toHaveBeenCalledOnce();
  });

  it('rejects creating a profile when one already exists (1:1 invariant)', async () => {
    const profileRepo = createMockProfileRepo({
      findByUserId: vi.fn().mockResolvedValue(fakeProfile),
    });
    const service = new ProfileService(createMockUserRepo(), profileRepo, createMockCloudinary());

    await expect(
      service.createProfile('user-1', { profileType: 'designer', displayName: 'Ada' }),
    ).rejects.toMatchObject({ statusCode: 409 });
    expect(profileRepo.create).not.toHaveBeenCalled();
  });
});

describe('ProfileService.getPublicProfile', () => {
  it('excludes phone and email from the public view', async () => {
    const userRepo = createMockUserRepo({ findByUsername: vi.fn().mockResolvedValue(fakeUser) });
    const profileRepo = createMockProfileRepo({
      findByUserId: vi.fn().mockResolvedValue({ ...fakeProfile, phone: '+91-9999999999' }),
    });
    const service = new ProfileService(userRepo, profileRepo, createMockCloudinary());

    const result = await service.getPublicProfile({ username: 'ada_lovelace' });

    expect(result).not.toHaveProperty('phone');
    expect(result).not.toHaveProperty('email');
    expect(result.displayName).toBe('Ada Lovelace');
  });

  it('returns 404 for a suspended user instead of leaking their profile', async () => {
    const userRepo = createMockUserRepo({
      findByUsername: vi.fn().mockResolvedValue({ ...fakeUser, isSuspended: true }),
    });
    const service = new ProfileService(userRepo, createMockProfileRepo(), createMockCloudinary());

    await expect(service.getPublicProfile({ username: 'ada_lovelace' })).rejects.toMatchObject({
      statusCode: 404,
    });
  });

  it('returns 404 when the user does not exist', async () => {
    const userRepo = createMockUserRepo({ findByUsername: vi.fn().mockResolvedValue(null) });
    const service = new ProfileService(userRepo, createMockProfileRepo(), createMockCloudinary());

    await expect(service.getPublicProfile({ username: 'nobody' })).rejects.toMatchObject({
      statusCode: 404,
    });
  });
});

describe('ProfileService.uploadPhoto', () => {
  it('uploads a valid image, deletes the previous photo, and updates the profile', async () => {
    const profileRepo = createMockProfileRepo({
      findByUserId: vi.fn().mockResolvedValue({ ...fakeProfile, photoPublicId: 'old-public-id' }),
    });
    const cloudinary = createMockCloudinary({
      uploadImage: vi.fn().mockResolvedValue({
        url: 'https://cdn.example/new.jpg',
        publicId: 'new-public-id',
        bytes: 1024,
        format: 'jpg',
      }),
    });
    const service = new ProfileService(createMockUserRepo(), profileRepo, cloudinary);

    const file = {
      mimetype: 'image/jpeg',
      size: 1024,
      buffer: Buffer.from('fake'),
    } as Express.Multer.File;
    const result = await service.uploadPhoto('user-1', file);

    expect(result.photoUrl).toBe('https://cdn.example/new.jpg');
    expect(cloudinary.deleteAsset).toHaveBeenCalledWith('old-public-id', 'image');
    expect(profileRepo.setPhoto).toHaveBeenCalledWith(
      'user-1',
      'https://cdn.example/new.jpg',
      'new-public-id',
    );
  });

  it('rejects a non-image file before ever calling Cloudinary', async () => {
    const cloudinary = createMockCloudinary();
    const profileRepo = createMockProfileRepo({
      findByUserId: vi.fn().mockResolvedValue(fakeProfile),
    });
    const service = new ProfileService(createMockUserRepo(), profileRepo, cloudinary);

    const file = {
      mimetype: 'video/mp4',
      size: 1024,
      buffer: Buffer.from('fake'),
    } as Express.Multer.File;

    await expect(service.uploadPhoto('user-1', file)).rejects.toMatchObject({ statusCode: 400 });
    expect(cloudinary.uploadImage).not.toHaveBeenCalled();
  });
});

describe('ProfileService.updateProfile (profileType/role consistency)', () => {
  it('rejects a designer attempting to set profileType to "recruiter"', async () => {
    const userRepo = createMockUserRepo({
      findById: vi.fn().mockResolvedValue({ ...fakeUser, role: UserRole.DESIGNER }),
    });
    const profileRepo = createMockProfileRepo();
    const service = new ProfileService(userRepo, profileRepo, createMockCloudinary());

    await expect(
      service.updateProfile('user-1', { profileType: 'recruiter' }),
    ).rejects.toMatchObject({ statusCode: 400 });
    expect(profileRepo.updateByUserId).not.toHaveBeenCalled();
  });

  it('allows a recruiter to upgrade profileType to "brand"', async () => {
    const userRepo = createMockUserRepo({
      findById: vi.fn().mockResolvedValue({ ...fakeUser, role: UserRole.RECRUITER }),
    });
    const profileRepo = createMockProfileRepo({
      updateByUserId: vi.fn().mockResolvedValue({ ...fakeProfile, profileType: 'brand' }),
    });
    const service = new ProfileService(userRepo, profileRepo, createMockCloudinary());

    const result = await service.updateProfile('user-1', { profileType: 'brand' });

    expect(result.profileType).toBe('brand');
    expect(profileRepo.updateByUserId).toHaveBeenCalledWith('user-1', { profileType: 'brand' });
  });

  it('rejects a recruiter attempting to set profileType to "designer"', async () => {
    const userRepo = createMockUserRepo({
      findById: vi.fn().mockResolvedValue({ ...fakeUser, role: UserRole.RECRUITER }),
    });
    const profileRepo = createMockProfileRepo();
    const service = new ProfileService(userRepo, profileRepo, createMockCloudinary());

    await expect(
      service.updateProfile('user-1', { profileType: 'designer' }),
    ).rejects.toMatchObject({ statusCode: 400 });
  });
});
