import { describe, it, expect, vi } from 'vitest';
import { Types } from 'mongoose';
import { CollaborationService } from '@services/collaboration.service';
import type { ICollaborationRepository } from '@interfaces/collaboration-repository.interface';
import type { ICollaborationMemberRepository } from '@interfaces/collaboration-member-repository.interface';
import type { ICloudinaryService } from '@interfaces/cloudinary-service.interface';
import type { IProfileRepository } from '@interfaces/profile-repository.interface';
import type { IUserRepository } from '@interfaces/user-repository.interface';
import type { CollaborationDocument } from '@models/collaboration.model';
import type { CollaborationMemberDocument, CollaborationRole } from '@models/collaboration-member.model';

function createMockCollaborationRepo(
  overrides: Partial<ICollaborationRepository> = {},
): ICollaborationRepository {
  return {
    create: vi.fn(),
    findById: vi.fn(),
    updateById: vi.fn(),
    deleteById: vi.fn(),
    setStatus: vi.fn(),
    incrementCount: vi.fn(),
    listByOwner: vi.fn(),
    listByIds: vi.fn().mockResolvedValue({ items: [], totalItems: 0 }),
    listPublic: vi.fn().mockResolvedValue({ items: [], totalItems: 0 }),
    getTopRequiredSkills: vi.fn().mockResolvedValue([]),
    recommendForSkills: vi.fn().mockResolvedValue([]),
    setModerationStatus: vi.fn().mockResolvedValue(undefined),
    countAll: vi.fn().mockResolvedValue(0),
    ...overrides,
  };
}

function createMockMemberRepo(
  overrides: Partial<ICollaborationMemberRepository> = {},
): ICollaborationMemberRepository {
  return {
    create: vi.fn(),
    findById: vi.fn(),
    findByCollaborationAndUser: vi.fn().mockResolvedValue(null),
    updateRole: vi.fn(),
    deleteById: vi.fn(),
    listByCollaboration: vi.fn().mockResolvedValue([]),
    listCollaborationIdsByUser: vi.fn().mockResolvedValue([]),
    countByCollaboration: vi.fn().mockResolvedValue(0),
    ...overrides,
  };
}

function createMockCloudinary(overrides: Partial<ICloudinaryService> = {}): ICloudinaryService {
  return {
    uploadImage: vi.fn().mockResolvedValue({ url: 'https://cdn/mood.jpg', publicId: 'mood-1', bytes: 100, format: 'jpg' }),
    uploadVideo: vi.fn(),
    uploadRaw: vi.fn(),
    deleteAsset: vi.fn(),
    getVideoThumbnailUrl: vi.fn(),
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

const OWNER_ID = new Types.ObjectId().toString();
const OTHER_USER_ID = new Types.ObjectId().toString();
const COLLAB_ID = new Types.ObjectId().toString();

function makeCollaboration(overrides: Partial<CollaborationDocument> = {}): CollaborationDocument {
  return {
    id: COLLAB_ID,
    _id: new Types.ObjectId(COLLAB_ID),
    ownerId: new Types.ObjectId(OWNER_ID),
    title: 'Monsoon Capsule',
    description: 'A small capsule collection.',
    moodBoardUrl: null,
    moodBoardPublicId: null,
    referenceImages: [],
    requiredSkills: ['Pattern Making'],
    category: 'Womenswear',
    projectType: 'personal',
    timeline: { startDate: null, endDate: null },
    expectedDeliverables: [],
    visibility: 'public',
    maxTeamSize: 6,
    membersCount: 1,
    status: 'active',
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  } as CollaborationDocument;
}

function makeMember(overrides: Partial<CollaborationMemberDocument> = {}): CollaborationMemberDocument {
  return {
    id: new Types.ObjectId().toString(),
    collaborationId: new Types.ObjectId(COLLAB_ID),
    userId: new Types.ObjectId(OTHER_USER_ID),
    role: 'designer' as CollaborationRole,
    customRoleLabel: null,
    joinedAt: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  } as CollaborationMemberDocument;
}

function buildService(opts: {
  collaborationRepo?: ICollaborationRepository;
  memberRepo?: ICollaborationMemberRepository;
  cloudinary?: ICloudinaryService;
  profileRepo?: IProfileRepository;
  userRepo?: IUserRepository;
} = {}) {
  return new CollaborationService(
    opts.collaborationRepo ?? createMockCollaborationRepo({ findById: vi.fn().mockResolvedValue(makeCollaboration()) }),
    opts.memberRepo ?? createMockMemberRepo(),
    opts.cloudinary ?? createMockCloudinary(),
    opts.profileRepo ?? createMockProfileRepo(),
    opts.userRepo ?? createMockUserRepo(),
  );
}

describe('CollaborationService.createCollaboration', () => {
  it('creates the collaboration and an owner membership row', async () => {
    const collaborationRepo = createMockCollaborationRepo({
      create: vi.fn().mockImplementation(async (input) => makeCollaboration(input)),
    });
    const memberRepo = createMockMemberRepo();
    const service = buildService({ collaborationRepo, memberRepo });

    const dto = await service.createCollaboration(OWNER_ID, {
      title: 'Monsoon Capsule',
      description: 'A small capsule collection.',
      category: 'Womenswear',
    });

    expect(collaborationRepo.create).toHaveBeenCalledWith(expect.objectContaining({ ownerId: OWNER_ID }));
    expect(memberRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({ role: 'owner', userId: expect.any(Types.ObjectId) }),
    );
    expect(dto.myRole).toBe('owner');
  });

  it('uploads a mood board image via cloudinary when provided', async () => {
    const cloudinary = createMockCloudinary();
    const collaborationRepo = createMockCollaborationRepo({
      create: vi.fn().mockImplementation(async (input) => makeCollaboration(input)),
    });
    const service = buildService({ collaborationRepo, cloudinary });
    const file = { mimetype: 'image/jpeg', size: 1000, buffer: Buffer.from('x') } as Express.Multer.File;

    await service.createCollaboration(OWNER_ID, { title: 'T', description: 'D', category: 'C' }, file);

    expect(cloudinary.uploadImage).toHaveBeenCalled();
    expect(collaborationRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({ moodBoardUrl: 'https://cdn/mood.jpg', moodBoardPublicId: 'mood-1' }),
    );
  });
});

describe('CollaborationService.getCollaboration visibility', () => {
  it('allows anonymous viewers to see a public collaboration', async () => {
    const service = buildService();
    const dto = await service.getCollaboration(COLLAB_ID);
    expect(dto.myRole).toBeNull();
  });

  it('hides a private collaboration from a non-member (404, not 403)', async () => {
    const collaborationRepo = createMockCollaborationRepo({
      findById: vi.fn().mockResolvedValue(makeCollaboration({ visibility: 'private' })),
    });
    const service = buildService({ collaborationRepo });

    await expect(service.getCollaboration(COLLAB_ID, OTHER_USER_ID)).rejects.toMatchObject({ statusCode: 404 });
  });

  it('allows a member to see a private collaboration and reports their role', async () => {
    const collaborationRepo = createMockCollaborationRepo({
      findById: vi.fn().mockResolvedValue(makeCollaboration({ visibility: 'private' })),
    });
    const memberRepo = createMockMemberRepo({ findByCollaborationAndUser: vi.fn().mockResolvedValue(makeMember()) });
    const service = buildService({ collaborationRepo, memberRepo });

    const dto = await service.getCollaboration(COLLAB_ID, OTHER_USER_ID);
    expect(dto.myRole).toBe('designer');
  });

  it('allows the owner to see their own private collaboration', async () => {
    const collaborationRepo = createMockCollaborationRepo({
      findById: vi.fn().mockResolvedValue(makeCollaboration({ visibility: 'private' })),
    });
    const service = buildService({ collaborationRepo });

    const dto = await service.getCollaboration(COLLAB_ID, OWNER_ID);
    expect(dto.myRole).toBe('owner');
  });
});

describe('CollaborationService management permissions', () => {
  it('allows the owner to update the collaboration', async () => {
    const collaborationRepo = createMockCollaborationRepo({
      findById: vi.fn().mockResolvedValue(makeCollaboration()),
      updateById: vi.fn().mockResolvedValue(makeCollaboration({ title: 'New Title' })),
    });
    const service = buildService({ collaborationRepo });

    const dto = await service.updateCollaboration(OWNER_ID, COLLAB_ID, { title: 'New Title' });
    expect(dto.title).toBe('New Title');
  });

  it('allows a co_owner to update the collaboration', async () => {
    const collaborationRepo = createMockCollaborationRepo({
      findById: vi.fn().mockResolvedValue(makeCollaboration()),
      updateById: vi.fn().mockResolvedValue(makeCollaboration({ title: 'New Title' })),
    });
    const memberRepo = createMockMemberRepo({
      findByCollaborationAndUser: vi.fn().mockResolvedValue(makeMember({ role: 'co_owner' })),
    });
    const service = buildService({ collaborationRepo, memberRepo });

    await expect(service.updateCollaboration(OTHER_USER_ID, COLLAB_ID, { title: 'New Title' })).resolves.toBeDefined();
  });

  it('rejects a plain designer member updating the collaboration', async () => {
    const collaborationRepo = createMockCollaborationRepo({ findById: vi.fn().mockResolvedValue(makeCollaboration()) });
    const memberRepo = createMockMemberRepo({
      findByCollaborationAndUser: vi.fn().mockResolvedValue(makeMember({ role: 'designer' })),
    });
    const service = buildService({ collaborationRepo, memberRepo });

    await expect(service.updateCollaboration(OTHER_USER_ID, COLLAB_ID, { title: 'X' })).rejects.toMatchObject({
      statusCode: 403,
    });
  });

  it('rejects deletion by anyone other than the owner, including a co_owner', async () => {
    const collaborationRepo = createMockCollaborationRepo({ findById: vi.fn().mockResolvedValue(makeCollaboration()) });
    const memberRepo = createMockMemberRepo({
      findByCollaborationAndUser: vi.fn().mockResolvedValue(makeMember({ role: 'co_owner' })),
    });
    const service = buildService({ collaborationRepo, memberRepo });

    await expect(service.deleteCollaboration(OTHER_USER_ID, COLLAB_ID)).rejects.toMatchObject({ statusCode: 403 });
  });

  it('deletes mood board and reference image assets on delete', async () => {
    const collaboration = makeCollaboration({
      moodBoardPublicId: 'mood-1',
      referenceImages: [{ url: 'u', publicId: 'ref-1' }],
    });
    const collaborationRepo = createMockCollaborationRepo({ findById: vi.fn().mockResolvedValue(collaboration) });
    const cloudinary = createMockCloudinary();
    const service = buildService({ collaborationRepo, cloudinary });

    await service.deleteCollaboration(OWNER_ID, COLLAB_ID);

    expect(cloudinary.deleteAsset).toHaveBeenCalledWith('mood-1', 'image');
    expect(cloudinary.deleteAsset).toHaveBeenCalledWith('ref-1', 'image');
    expect(collaborationRepo.deleteById).toHaveBeenCalledWith(COLLAB_ID);
  });
});

describe('CollaborationService.leaveCollaboration', () => {
  it('rejects the owner leaving their own collaboration', async () => {
    const collaborationRepo = createMockCollaborationRepo({ findById: vi.fn().mockResolvedValue(makeCollaboration()) });
    const service = buildService({ collaborationRepo });

    await expect(service.leaveCollaboration(OWNER_ID, COLLAB_ID)).rejects.toMatchObject({ statusCode: 400 });
  });

  it('removes a member and decrements the count', async () => {
    const collaborationRepo = createMockCollaborationRepo({ findById: vi.fn().mockResolvedValue(makeCollaboration()) });
    const membership = makeMember();
    const memberRepo = createMockMemberRepo({ findByCollaborationAndUser: vi.fn().mockResolvedValue(membership) });
    const service = buildService({ collaborationRepo, memberRepo });

    await service.leaveCollaboration(OTHER_USER_ID, COLLAB_ID);

    expect(memberRepo.deleteById).toHaveBeenCalledWith(membership.id);
    expect(collaborationRepo.incrementCount).toHaveBeenCalledWith(COLLAB_ID, 'membersCount', -1);
  });
});

describe('CollaborationService.removeMember', () => {
  it('rejects removing the owner', async () => {
    const collaborationRepo = createMockCollaborationRepo({ findById: vi.fn().mockResolvedValue(makeCollaboration()) });
    const ownerMembership = makeMember({ id: 'owner-member-id', userId: new Types.ObjectId(OWNER_ID), role: 'owner' });
    const memberRepo = createMockMemberRepo({ findById: vi.fn().mockResolvedValue(ownerMembership) });
    const service = buildService({ collaborationRepo, memberRepo });

    await expect(service.removeMember(OWNER_ID, COLLAB_ID, 'owner-member-id')).rejects.toMatchObject({
      statusCode: 400,
    });
  });

  it('allows the owner to remove another member', async () => {
    const collaborationRepo = createMockCollaborationRepo({ findById: vi.fn().mockResolvedValue(makeCollaboration()) });
    const membership = makeMember();
    const memberRepo = createMockMemberRepo({ findById: vi.fn().mockResolvedValue(membership) });
    const service = buildService({ collaborationRepo, memberRepo });

    await service.removeMember(OWNER_ID, COLLAB_ID, membership.id as string);

    expect(memberRepo.deleteById).toHaveBeenCalledWith(membership.id);
  });
});

describe('CollaborationService.listMembers', () => {
  it('enriches members with a designer summary', async () => {
    const member = makeMember();
    const memberRepo = createMockMemberRepo({ listByCollaboration: vi.fn().mockResolvedValue([member]) });
    const profileRepo = createMockProfileRepo({
      findByUserIds: vi.fn().mockResolvedValue([
        { userId: new Types.ObjectId(OTHER_USER_ID), displayName: 'Dana Designer', headline: null, photoUrl: null },
      ]),
    });
    const userRepo = createMockUserRepo({ findByIds: vi.fn().mockResolvedValue([{ id: OTHER_USER_ID, username: 'dana' }]) });
    const service = buildService({ memberRepo, profileRepo, userRepo });

    const members = await service.listMembers(COLLAB_ID, OWNER_ID);

    expect(members).toHaveLength(1);
    expect(members[0].designer.displayName).toBe('Dana Designer');
    expect(members[0].role).toBe('designer');
  });

  it('hides members of a private collaboration from a non-member (404, not 403)', async () => {
    const collaborationRepo = createMockCollaborationRepo({
      findById: vi.fn().mockResolvedValue(makeCollaboration({ visibility: 'private' })),
    });
    const service = buildService({ collaborationRepo });

    await expect(service.listMembers(COLLAB_ID, OTHER_USER_ID)).rejects.toMatchObject({ statusCode: 404 });
  });
});
