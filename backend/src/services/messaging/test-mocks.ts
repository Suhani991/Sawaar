import { vi } from 'vitest';
import { Types } from 'mongoose';
import type { IConversationRepository } from '@interfaces/conversation-repository.interface';
import type { IConversationMemberRepository } from '@interfaces/conversation-member-repository.interface';
import type { IMessageRepository } from '@interfaces/message-repository.interface';
import type { IMessageAttachmentRepository } from '@interfaces/message-attachment-repository.interface';
import type { IMessageReactionRepository } from '@interfaces/message-reaction-repository.interface';
import type { IMessageReadStatusRepository } from '@interfaces/message-read-status-repository.interface';
import type { IProfileRepository } from '@interfaces/profile-repository.interface';
import type { IUserRepository } from '@interfaces/user-repository.interface';
import type { ICloudinaryService } from '@interfaces/cloudinary-service.interface';
import type { IRealtimeEmitter } from '@interfaces/realtime-emitter.interface';
import type { ConversationDocument, ConversationType } from '@models/conversation.model';
import type {
  ConversationMemberDocument,
  ConversationMemberRole,
} from '@models/conversation-member.model';
import type { MessageDocument, MessageType } from '@models/message.model';
import type { MessageReadStatusDocument } from '@models/message-read-status.model';

/** Shared mock factories + document builders for the messaging service specs. */

export function oid(): Types.ObjectId {
  return new Types.ObjectId();
}

export function makeConversation(overrides: Partial<ConversationDocument> = {}): ConversationDocument {
  const _id = (overrides._id as Types.ObjectId) ?? oid();
  return {
    _id,
    id: _id.toString(),
    type: 'direct' as ConversationType,
    title: null,
    avatarUrl: null,
    avatarPublicId: null,
    ownerId: null,
    createdBy: oid(),
    collaborationId: null,
    directKey: null,
    membersCount: 2,
    lastMessageId: null,
    lastMessagePreview: null,
    lastMessageSenderId: null,
    lastMessageAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  } as unknown as ConversationDocument;
}

export function makeMember(overrides: Partial<ConversationMemberDocument> = {}): ConversationMemberDocument {
  const _id = (overrides._id as Types.ObjectId) ?? oid();
  return {
    _id,
    id: _id.toString(),
    conversationId: oid(),
    userId: oid(),
    role: 'member' as ConversationMemberRole,
    isPinned: false,
    isArchived: false,
    isMuted: false,
    joinedAt: new Date(),
    leftAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    save: vi.fn(),
    ...overrides,
  } as unknown as ConversationMemberDocument;
}

export function makeMessage(overrides: Partial<MessageDocument> = {}): MessageDocument {
  const _id = (overrides._id as Types.ObjectId) ?? oid();
  return {
    _id,
    id: _id.toString(),
    conversationId: oid(),
    senderId: oid(),
    type: 'text' as MessageType,
    text: 'hello',
    sharePreview: null,
    replyToId: null,
    forwardedFromId: null,
    isEdited: false,
    editedAt: null,
    isDeleted: false,
    deletedAt: null,
    attachmentsCount: 0,
    reactionsCount: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  } as unknown as MessageDocument;
}

export function makeReadStatus(
  overrides: Partial<MessageReadStatusDocument> = {},
): MessageReadStatusDocument {
  return {
    _id: oid(),
    conversationId: oid(),
    userId: oid(),
    lastReadMessageId: null,
    lastReadAt: null,
    lastDeliveredMessageId: null,
    lastDeliveredAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  } as unknown as MessageReadStatusDocument;
}

export function createMockConversationRepo(
  overrides: Partial<IConversationRepository> = {},
): IConversationRepository {
  return {
    create: vi.fn(),
    findById: vi.fn().mockResolvedValue(null),
    findByDirectKey: vi.fn().mockResolvedValue(null),
    listByIds: vi.fn().mockResolvedValue([]),
    updateById: vi.fn(),
    setLastMessage: vi.fn(),
    incrementMembersCount: vi.fn(),
    deleteById: vi.fn(),
    ...overrides,
  };
}

export function createMockMemberRepo(
  overrides: Partial<IConversationMemberRepository> = {},
): IConversationMemberRepository {
  return {
    create: vi.fn(),
    createMany: vi.fn().mockResolvedValue([]),
    findById: vi.fn().mockResolvedValue(null),
    findByConversationAndUser: vi.fn().mockResolvedValue(null),
    listByConversation: vi.fn().mockResolvedValue([]),
    listByConversationIds: vi.fn().mockResolvedValue([]),
    listByUser: vi.fn().mockResolvedValue([]),
    listDistinctCoMemberIds: vi.fn().mockResolvedValue([]),
    updateFlags: vi.fn(),
    updateRole: vi.fn(),
    setLeft: vi.fn(),
    countActiveByConversation: vi.fn().mockResolvedValue(0),
    deleteByConversation: vi.fn(),
    ...overrides,
  };
}

export function createMockMessageRepo(overrides: Partial<IMessageRepository> = {}): IMessageRepository {
  return {
    create: vi.fn(),
    findById: vi.fn().mockResolvedValue(null),
    findByIds: vi.fn().mockResolvedValue([]),
    listByConversation: vi.fn().mockResolvedValue([]),
    search: vi.fn().mockResolvedValue([]),
    editText: vi.fn(),
    softDelete: vi.fn(),
    incrementCount: vi.fn(),
    countSince: vi.fn().mockResolvedValue(0),
    deleteByConversation: vi.fn(),
    countAll: vi.fn().mockResolvedValue(0),
    ...overrides,
  };
}

export function createMockAttachmentRepo(
  overrides: Partial<IMessageAttachmentRepository> = {},
): IMessageAttachmentRepository {
  return {
    createMany: vi.fn().mockResolvedValue([]),
    listByMessageIds: vi.fn().mockResolvedValue([]),
    listByConversation: vi.fn().mockResolvedValue([]),
    listAllByConversation: vi.fn().mockResolvedValue([]),
    deleteByMessage: vi.fn(),
    deleteByConversation: vi.fn(),
    ...overrides,
  };
}

export function createMockReactionRepo(
  overrides: Partial<IMessageReactionRepository> = {},
): IMessageReactionRepository {
  return {
    create: vi.fn(),
    findByMessageUserEmoji: vi.fn().mockResolvedValue(null),
    deleteById: vi.fn(),
    listByMessageIds: vi.fn().mockResolvedValue([]),
    deleteByMessage: vi.fn(),
    deleteByConversation: vi.fn(),
    ...overrides,
  };
}

export function createMockReadStatusRepo(
  overrides: Partial<IMessageReadStatusRepository> = {},
): IMessageReadStatusRepository {
  return {
    findByConversationAndUser: vi.fn().mockResolvedValue(null),
    listByConversation: vi.fn().mockResolvedValue([]),
    listByUserAndConversations: vi.fn().mockResolvedValue([]),
    markRead: vi.fn().mockResolvedValue(makeReadStatus()),
    markDelivered: vi.fn().mockResolvedValue(makeReadStatus()),
    deleteByConversation: vi.fn(),
    ...overrides,
  };
}

export function createMockProfileRepo(overrides: Partial<IProfileRepository> = {}): IProfileRepository {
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

export function createMockUserRepo(overrides: Partial<IUserRepository> = {}): IUserRepository {
  return {
    create: vi.fn(),
    findById: vi.fn().mockResolvedValue(null),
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

export function createMockCloudinary(overrides: Partial<ICloudinaryService> = {}): ICloudinaryService {
  return {
    uploadImage: vi.fn().mockResolvedValue({ url: 'https://cdn/i.jpg', publicId: 'i-1', bytes: 100, format: 'jpg' }),
    uploadVideo: vi.fn().mockResolvedValue({ url: 'https://cdn/v.mp4', publicId: 'v-1', bytes: 100, format: 'mp4' }),
    uploadRaw: vi.fn().mockResolvedValue({ url: 'https://cdn/d.pdf', publicId: 'd-1', bytes: 100, format: 'pdf' }),
    deleteAsset: vi.fn(),
    getVideoThumbnailUrl: vi.fn().mockReturnValue('https://cdn/thumb.jpg'),
    ...overrides,
  };
}

export function createMockEmitter(): IRealtimeEmitter {
  return {
    emitToUser: vi.fn(),
    emitToUsers: vi.fn(),
    emitToConversation: vi.fn(),
  };
}
