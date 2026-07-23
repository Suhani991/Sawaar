import { describe, it, expect, vi } from 'vitest';
import { AuthService } from '@services/auth.service';
import type { UserDocument } from '@models/user.model';
import type { ProfileDocument } from '@models/profile.model';
import type { IUserRepository } from '@interfaces/user-repository.interface';
import type { IProfileRepository } from '@interfaces/profile-repository.interface';
import type { IEmailService } from '@interfaces/email-service.interface';
import type { RegisterDto } from '@validators/auth.dto';
import { UserRole } from '@sawaar/shared';
import { hashValue } from '@utils/hash';

function createMockUserRepo(overrides: Partial<IUserRepository> = {}): IUserRepository {
  return {
    create: vi.fn(),
    findById: vi.fn(),
    findByEmailWithSecrets: vi.fn(),
    findByEmail: vi.fn(),
    findByUsername: vi.fn(),
    findByIds: vi.fn(),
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
    create: vi.fn().mockResolvedValue({} as ProfileDocument),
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

function createMockEmailService(overrides: Partial<IEmailService> = {}): IEmailService {
  return {
    sendVerificationEmail: vi.fn(),
    sendPasswordResetEmail: vi.fn(),
    ...overrides,
  };
}

const validRegisterDto: RegisterDto = {
  name: 'Ada Lovelace',
  username: 'ada_lovelace',
  email: 'ada@example.com',
  password: 'Password123',
  role: 'designer',
};

describe('AuthService.register', () => {
  it('creates a user + profile and returns tokens when email/username are free', async () => {
    const fakeUser = {
      id: 'user-1',
      _id: 'user-1',
      name: validRegisterDto.name,
      username: validRegisterDto.username,
      email: validRegisterDto.email,
      role: UserRole.DESIGNER,
      isVerified: false,
      isSuspended: false,
      lastLoginAt: null,
      createdAt: new Date(),
    } as unknown as UserDocument;

    const userRepo = createMockUserRepo({
      findByEmail: vi.fn().mockResolvedValue(null),
      findByUsername: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockResolvedValue(fakeUser),
    });
    const profileRepo = createMockProfileRepo();
    const emailService = createMockEmailService();

    const authService = new AuthService(userRepo, profileRepo, emailService);
    const result = await authService.register(validRegisterDto);

    expect(userRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        email: validRegisterDto.email,
        username: validRegisterDto.username,
        role: UserRole.DESIGNER,
      }),
    );
    expect(profileRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'user-1',
        profileType: 'designer',
        displayName: validRegisterDto.name,
      }),
    );
    expect(emailService.sendVerificationEmail).toHaveBeenCalledOnce();
    expect(result.user.email).toBe(validRegisterDto.email);
    expect(result.tokens.accessToken).toEqual(expect.any(String));
    expect(result.tokens.refreshToken).toEqual(expect.any(String));
    expect(userRepo.setRefreshTokenHash).toHaveBeenCalledWith('user-1', expect.any(String));
  });

  it('rejects registration when the email is already taken', async () => {
    const userRepo = createMockUserRepo({
      findByEmail: vi.fn().mockResolvedValue({ id: 'existing' } as unknown as UserDocument),
      findByUsername: vi.fn().mockResolvedValue(null),
    });
    const authService = new AuthService(
      userRepo,
      createMockProfileRepo(),
      createMockEmailService(),
    );

    await expect(authService.register(validRegisterDto)).rejects.toMatchObject({
      statusCode: 409,
    });
    expect(userRepo.create).not.toHaveBeenCalled();
  });

  it('rejects registration when the username is already taken', async () => {
    const userRepo = createMockUserRepo({
      findByEmail: vi.fn().mockResolvedValue(null),
      findByUsername: vi.fn().mockResolvedValue({ id: 'existing' } as unknown as UserDocument),
    });
    const authService = new AuthService(
      userRepo,
      createMockProfileRepo(),
      createMockEmailService(),
    );

    await expect(authService.register(validRegisterDto)).rejects.toMatchObject({
      statusCode: 409,
    });
    expect(userRepo.create).not.toHaveBeenCalled();
  });
});

describe('AuthService.login', () => {
  it('returns tokens and updates lastLoginAt for correct credentials', async () => {
    const passwordHash = await hashValue('Password123');
    const fakeUser = {
      id: 'user-1',
      name: 'Ada',
      username: 'ada',
      email: 'ada@example.com',
      role: UserRole.DESIGNER,
      isVerified: true,
      isSuspended: false,
      suspendedReason: null,
      passwordHash,
      lastLoginAt: null,
      createdAt: new Date(),
    } as unknown as UserDocument;

    const userRepo = createMockUserRepo({
      findByEmailWithSecrets: vi.fn().mockResolvedValue(fakeUser),
    });
    const authService = new AuthService(
      userRepo,
      createMockProfileRepo(),
      createMockEmailService(),
    );

    const result = await authService.login({ email: 'ada@example.com', password: 'Password123' });

    expect(result.user.email).toBe('ada@example.com');
    expect(result.tokens.accessToken).toEqual(expect.any(String));
    expect(userRepo.updateLastLoginAt).toHaveBeenCalledWith('user-1');
  });

  it('rejects an unknown email without revealing whether the account exists', async () => {
    const userRepo = createMockUserRepo({
      findByEmailWithSecrets: vi.fn().mockResolvedValue(null),
    });
    const authService = new AuthService(
      userRepo,
      createMockProfileRepo(),
      createMockEmailService(),
    );

    await expect(
      authService.login({ email: 'nobody@example.com', password: 'whatever' }),
    ).rejects.toMatchObject({ statusCode: 401 });
  });

  it('rejects an incorrect password with the same generic message as an unknown email', async () => {
    const passwordHash = await hashValue('CorrectPassword1');
    const fakeUser = {
      id: 'user-1',
      email: 'ada@example.com',
      role: UserRole.DESIGNER,
      isSuspended: false,
      passwordHash,
    } as unknown as UserDocument;

    const userRepo = createMockUserRepo({
      findByEmailWithSecrets: vi.fn().mockResolvedValue(fakeUser),
    });
    const authService = new AuthService(
      userRepo,
      createMockProfileRepo(),
      createMockEmailService(),
    );

    await expect(
      authService.login({ email: 'ada@example.com', password: 'WrongPassword1' }),
    ).rejects.toMatchObject({ statusCode: 401 });
  });

  it('rejects a suspended account even with correct credentials', async () => {
    const passwordHash = await hashValue('Password123');
    const fakeUser = {
      id: 'user-1',
      email: 'ada@example.com',
      role: UserRole.DESIGNER,
      isSuspended: true,
      suspendedReason: 'Terms violation',
      passwordHash,
    } as unknown as UserDocument;

    const userRepo = createMockUserRepo({
      findByEmailWithSecrets: vi.fn().mockResolvedValue(fakeUser),
    });
    const authService = new AuthService(
      userRepo,
      createMockProfileRepo(),
      createMockEmailService(),
    );

    await expect(
      authService.login({ email: 'ada@example.com', password: 'Password123' }),
    ).rejects.toMatchObject({ statusCode: 403 });
  });
});
