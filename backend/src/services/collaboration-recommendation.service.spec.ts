import { describe, it, expect, vi } from 'vitest';
import { Types } from 'mongoose';
import { CollaborationRecommendationService } from '@services/collaboration-recommendation.service';
import type { ICollaborationRepository } from '@interfaces/collaboration-repository.interface';
import type { ICollaborationMemberRepository } from '@interfaces/collaboration-member-repository.interface';
import type { IProfileRepository, CandidateProfile } from '@interfaces/profile-repository.interface';
import type { IPortfolioProjectRepository } from '@interfaces/portfolio-project-repository.interface';
import type { IUserRepository } from '@interfaces/user-repository.interface';
import type { ICollaborationInvitationRepository } from '@interfaces/collaboration-invitation-repository.interface';
import type { CollaborationDocument } from '@models/collaboration.model';
import type { CollaborationMemberDocument } from '@models/collaboration-member.model';
import type { UserDocument } from '@models/user.model';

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
    findCandidatesBySkills: vi.fn().mockResolvedValue([]),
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
    findById: vi.fn(),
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

const OWNER_ID = new Types.ObjectId().toString();
const MEMBER_ID = new Types.ObjectId().toString();
const CANDIDATE_ID = new Types.ObjectId().toString();
const COLLAB_ID = new Types.ObjectId().toString();

function makeCollaboration(overrides: Partial<CollaborationDocument> = {}): CollaborationDocument {
  return {
    id: COLLAB_ID,
    ownerId: new Types.ObjectId(OWNER_ID),
    requiredSkills: ['Pattern Making'],
    category: 'Womenswear',
    ...overrides,
  } as CollaborationDocument;
}

function makeMember(overrides: Partial<CollaborationMemberDocument> = {}): CollaborationMemberDocument {
  return {
    id: new Types.ObjectId().toString(),
    collaborationId: new Types.ObjectId(COLLAB_ID),
    userId: new Types.ObjectId(MEMBER_ID),
    role: 'designer',
    ...overrides,
  } as CollaborationMemberDocument;
}

function makeCandidate(overrides: Partial<CandidateProfile> = {}): CandidateProfile {
  return {
    userId: CANDIDATE_ID,
    displayName: 'Ada Lovelace',
    headline: null,
    skills: ['Pattern Making'],
    softwareSkills: [],
    hasEducation: true,
    experienceYears: 3,
    overlapCount: 1,
    ...overrides,
  };
}

function buildService(opts: {
  collaborationRepo?: ICollaborationRepository;
  memberRepo?: ICollaborationMemberRepository;
  profileRepo?: IProfileRepository;
  projectRepo?: IPortfolioProjectRepository;
  userRepo?: IUserRepository;
  invitationRepo?: ICollaborationInvitationRepository;
} = {}) {
  return new CollaborationRecommendationService(
    opts.collaborationRepo ?? createMockCollaborationRepo({ findById: vi.fn().mockResolvedValue(makeCollaboration()) }),
    opts.memberRepo ?? createMockMemberRepo(),
    opts.profileRepo ?? createMockProfileRepo(),
    opts.projectRepo ?? createMockProjectRepo(),
    opts.userRepo ?? createMockUserRepo({ findByIds: vi.fn().mockResolvedValue([{ id: CANDIDATE_ID, username: 'ada' } as UserDocument]) }),
    opts.invitationRepo ?? createMockInvitationRepo(),
  );
}

describe('CollaborationRecommendationService.getRecommendedCollaborators', () => {
  it('rejects a non-member requesting recommendations (404, not 403)', async () => {
    const service = buildService();
    await expect(service.getRecommendedCollaborators(CANDIDATE_ID, COLLAB_ID)).rejects.toMatchObject({
      statusCode: 404,
    });
  });

  it('scores and ranks prefiltered candidates, enriched with a designer summary', async () => {
    const profileRepo = createMockProfileRepo({
      findCandidatesBySkills: vi.fn().mockResolvedValue([makeCandidate()]),
      findByUserIds: vi.fn().mockResolvedValue([
        { userId: new Types.ObjectId(CANDIDATE_ID), displayName: 'Ada Lovelace', headline: null, photoUrl: null },
      ]),
    });
    const service = buildService({ profileRepo });

    const results = await service.getRecommendedCollaborators(OWNER_ID, COLLAB_ID);

    expect(results).toHaveLength(1);
    expect(results[0].designer.displayName).toBe('Ada Lovelace');
    expect(results[0].score).toBeGreaterThan(0);
    expect(results[0].reasons.length).toBeGreaterThan(0);
  });

  it('excludes existing members and pending invitees from recommendations', async () => {
    const profileRepo = createMockProfileRepo({
      findCandidatesBySkills: vi.fn().mockResolvedValue([makeCandidate(), makeCandidate({ userId: MEMBER_ID })]),
    });
    const memberRepo = createMockMemberRepo({ listByCollaboration: vi.fn().mockResolvedValue([makeMember()]) });
    const invitationRepo = createMockInvitationRepo({
      listByCollaboration: vi.fn().mockResolvedValue([
        { inviteeId: new Types.ObjectId(CANDIDATE_ID) },
      ]),
    });
    const service = buildService({ profileRepo, memberRepo, invitationRepo });

    const results = await service.getRecommendedCollaborators(OWNER_ID, COLLAB_ID);

    expect(results).toHaveLength(0);
  });

  it('returns an empty list when the collaboration has no required skills', async () => {
    const collaborationRepo = createMockCollaborationRepo({
      findById: vi.fn().mockResolvedValue(makeCollaboration({ requiredSkills: [] })),
    });
    const service = buildService({ collaborationRepo });

    const results = await service.getRecommendedCollaborators(OWNER_ID, COLLAB_ID);
    expect(results).toEqual([]);
  });
});

describe('CollaborationRecommendationService.getSuggestedSkills', () => {
  it('delegates to the repository aggregation', async () => {
    const collaborationRepo = createMockCollaborationRepo({
      getTopRequiredSkills: vi.fn().mockResolvedValue([{ skill: 'Pattern Making', count: 5 }]),
    });
    const service = buildService({ collaborationRepo });

    const result = await service.getSuggestedSkills();
    expect(result).toEqual([{ skill: 'Pattern Making', count: 5 }]);
  });
});
