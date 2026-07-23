import { describe, it, expect, vi } from 'vitest';
import { Types } from 'mongoose';
import { CollaborationInvitationService } from '@services/collaboration-invitation.service';
import type { ICollaborationInvitationRepository, CreateInvitationInput } from '@interfaces/collaboration-invitation-repository.interface';
import type { ICollaborationRepository } from '@interfaces/collaboration-repository.interface';
import type { ICollaborationMemberRepository } from '@interfaces/collaboration-member-repository.interface';
import type { IUserRepository } from '@interfaces/user-repository.interface';
import type { IProfileRepository } from '@interfaces/profile-repository.interface';
import type { CollaborationInvitationDocument } from '@models/collaboration-invitation.model';
import type { CollaborationDocument } from '@models/collaboration.model';
import type { CollaborationMemberDocument } from '@models/collaboration-member.model';
import type { UserDocument } from '@models/user.model';

function createMockInvitationRepo(
  overrides: Partial<ICollaborationInvitationRepository> = {},
): ICollaborationInvitationRepository {
  return {
    create: vi.fn(),
    findById: vi.fn(),
    existsPending: vi.fn().mockResolvedValue(false),
    setStatus: vi.fn(),
    listByCollaboration: vi.fn().mockResolvedValue([]),
    listByInvitee: vi.fn().mockResolvedValue([]),
    countByInvitee: vi.fn().mockResolvedValue(0),
    ...overrides,
  };
}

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
    listByIds: vi.fn(),
    listPublic: vi.fn(),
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

function createMockUserRepo(overrides: Partial<IUserRepository> = {}): IUserRepository {
  return {
    create: vi.fn(),
    findById: vi.fn().mockResolvedValue({ id: 'x', username: 'x' } as UserDocument),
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
    findByUserIds: vi.fn().mockResolvedValue([]),
    searchDesignersAdvanced: vi.fn().mockResolvedValue([]),
    getSkillDistribution: vi.fn().mockResolvedValue([]),
    incrementViewsCount: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

const OWNER_ID = new Types.ObjectId().toString();
const INVITEE_ID = new Types.ObjectId().toString();
const OTHER_USER_ID = new Types.ObjectId().toString();
const COLLAB_ID = new Types.ObjectId().toString();
const INVITATION_ID = new Types.ObjectId().toString();

function makeCollaboration(overrides: Partial<CollaborationDocument> = {}): CollaborationDocument {
  return {
    id: COLLAB_ID,
    _id: new Types.ObjectId(COLLAB_ID),
    ownerId: new Types.ObjectId(OWNER_ID),
    title: 'Monsoon Capsule',
    maxTeamSize: 6,
    membersCount: 1,
    ...overrides,
  } as CollaborationDocument;
}

function makeInvitation(overrides: Partial<CollaborationInvitationDocument> = {}): CollaborationInvitationDocument {
  return {
    id: INVITATION_ID,
    collaborationId: new Types.ObjectId(COLLAB_ID),
    inviterId: new Types.ObjectId(OWNER_ID),
    inviteeId: new Types.ObjectId(INVITEE_ID),
    role: 'designer',
    customRoleLabel: null,
    message: null,
    status: 'pending',
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  } as CollaborationInvitationDocument;
}

function makeMember(overrides: Partial<CollaborationMemberDocument> = {}): CollaborationMemberDocument {
  return {
    id: new Types.ObjectId().toString(),
    collaborationId: new Types.ObjectId(COLLAB_ID),
    userId: new Types.ObjectId(OTHER_USER_ID),
    role: 'designer',
    customRoleLabel: null,
    ...overrides,
  } as CollaborationMemberDocument;
}

function buildService(opts: {
  invitationRepo?: ICollaborationInvitationRepository;
  collaborationRepo?: ICollaborationRepository;
  memberRepo?: ICollaborationMemberRepository;
  userRepo?: IUserRepository;
  profileRepo?: IProfileRepository;
} = {}) {
  return new CollaborationInvitationService(
    opts.invitationRepo ?? createMockInvitationRepo(),
    opts.collaborationRepo ?? createMockCollaborationRepo({ findById: vi.fn().mockResolvedValue(makeCollaboration()) }),
    opts.memberRepo ?? createMockMemberRepo(),
    opts.userRepo ?? createMockUserRepo(),
    opts.profileRepo ?? createMockProfileRepo(),
  );
}

describe('CollaborationInvitationService.sendInvitation', () => {
  it('creates a pending invitation when the inviter manages the project', async () => {
    const invitationRepo = createMockInvitationRepo({
      create: vi.fn().mockImplementation(async (input: CreateInvitationInput) => makeInvitation(input as never)),
    });
    const service = buildService({ invitationRepo });

    const dto = await service.sendInvitation(OWNER_ID, COLLAB_ID, { inviteeId: INVITEE_ID, role: 'designer' });

    expect(invitationRepo.create).toHaveBeenCalledWith(expect.objectContaining({ role: 'designer' }));
    expect(dto.status).toBe('pending');
  });

  it('rejects a non-manager sending an invitation', async () => {
    const memberRepo = createMockMemberRepo({
      findByCollaborationAndUser: vi.fn().mockResolvedValue(makeMember({ role: 'designer' })),
    });
    const service = buildService({ memberRepo });

    await expect(
      service.sendInvitation(OTHER_USER_ID, COLLAB_ID, { inviteeId: INVITEE_ID, role: 'designer' }),
    ).rejects.toMatchObject({ statusCode: 403 });
  });

  it('rejects inviting yourself', async () => {
    const service = buildService();
    await expect(
      service.sendInvitation(OWNER_ID, COLLAB_ID, { inviteeId: OWNER_ID, role: 'designer' }),
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  it('rejects inviting someone already a member', async () => {
    const memberRepo = createMockMemberRepo({ findByCollaborationAndUser: vi.fn().mockResolvedValue(makeMember()) });
    const service = buildService({ memberRepo });

    await expect(
      service.sendInvitation(OWNER_ID, COLLAB_ID, { inviteeId: INVITEE_ID, role: 'designer' }),
    ).rejects.toMatchObject({ statusCode: 409 });
  });

  it('rejects inviting when the team is already at max size', async () => {
    const collaborationRepo = createMockCollaborationRepo({
      findById: vi.fn().mockResolvedValue(makeCollaboration({ membersCount: 6, maxTeamSize: 6 })),
    });
    const service = buildService({ collaborationRepo });

    await expect(
      service.sendInvitation(OWNER_ID, COLLAB_ID, { inviteeId: INVITEE_ID, role: 'designer' }),
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  it('rejects a duplicate pending invitation', async () => {
    const invitationRepo = createMockInvitationRepo({ existsPending: vi.fn().mockResolvedValue(true) });
    const service = buildService({ invitationRepo });

    await expect(
      service.sendInvitation(OWNER_ID, COLLAB_ID, { inviteeId: INVITEE_ID, role: 'designer' }),
    ).rejects.toMatchObject({ statusCode: 409 });
  });
});

describe('CollaborationInvitationService.acceptInvitation', () => {
  it('creates a membership row and marks the invitation accepted', async () => {
    const invitationRepo = createMockInvitationRepo({
      findById: vi.fn().mockResolvedValue(makeInvitation()),
      setStatus: vi.fn().mockResolvedValue(makeInvitation({ status: 'accepted' })),
    });
    const memberRepo = createMockMemberRepo();
    const collaborationRepo = createMockCollaborationRepo({ findById: vi.fn().mockResolvedValue(makeCollaboration()) });
    const service = buildService({ invitationRepo, memberRepo, collaborationRepo });

    const dto = await service.acceptInvitation(INVITEE_ID, INVITATION_ID);

    expect(memberRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({ role: 'designer', userId: expect.any(Types.ObjectId) }),
    );
    expect(collaborationRepo.incrementCount).toHaveBeenCalledWith(COLLAB_ID, 'membersCount', 1);
    expect(dto.status).toBe('accepted');
  });

  it('rejects accepting someone else\'s invitation', async () => {
    const invitationRepo = createMockInvitationRepo({ findById: vi.fn().mockResolvedValue(makeInvitation()) });
    const service = buildService({ invitationRepo });

    await expect(service.acceptInvitation(OTHER_USER_ID, INVITATION_ID)).rejects.toMatchObject({ statusCode: 403 });
  });

  it('rejects accepting a non-pending invitation', async () => {
    const invitationRepo = createMockInvitationRepo({
      findById: vi.fn().mockResolvedValue(makeInvitation({ status: 'rejected' })),
    });
    const service = buildService({ invitationRepo });

    await expect(service.acceptInvitation(INVITEE_ID, INVITATION_ID)).rejects.toMatchObject({ statusCode: 400 });
  });

  it('rejects accepting when the team has since filled up', async () => {
    const invitationRepo = createMockInvitationRepo({ findById: vi.fn().mockResolvedValue(makeInvitation()) });
    const collaborationRepo = createMockCollaborationRepo({
      findById: vi.fn().mockResolvedValue(makeCollaboration({ membersCount: 6, maxTeamSize: 6 })),
    });
    const service = buildService({ invitationRepo, collaborationRepo });

    await expect(service.acceptInvitation(INVITEE_ID, INVITATION_ID)).rejects.toMatchObject({ statusCode: 400 });
  });
});

describe('CollaborationInvitationService.rejectInvitation / withdrawInvitation', () => {
  it('rejects an invitation as the invitee', async () => {
    const invitationRepo = createMockInvitationRepo({
      findById: vi.fn().mockResolvedValue(makeInvitation()),
      setStatus: vi.fn().mockResolvedValue(makeInvitation({ status: 'rejected' })),
    });
    const service = buildService({ invitationRepo });

    const dto = await service.rejectInvitation(INVITEE_ID, INVITATION_ID);
    expect(dto.status).toBe('rejected');
  });

  it('withdraws a pending invitation as the owner', async () => {
    const invitationRepo = createMockInvitationRepo({ findById: vi.fn().mockResolvedValue(makeInvitation()) });
    const service = buildService({ invitationRepo });

    await service.withdrawInvitation(OWNER_ID, INVITATION_ID);

    expect(invitationRepo.setStatus).toHaveBeenCalledWith(INVITATION_ID, 'withdrawn');
  });

  it('rejects a non-manager withdrawing an invitation', async () => {
    const invitationRepo = createMockInvitationRepo({ findById: vi.fn().mockResolvedValue(makeInvitation()) });
    const service = buildService({ invitationRepo });

    await expect(service.withdrawInvitation(OTHER_USER_ID, INVITATION_ID)).rejects.toMatchObject({
      statusCode: 403,
    });
  });
});
