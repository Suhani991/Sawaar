import { describe, it, expect, vi } from 'vitest';
import { Types } from 'mongoose';
import { ConversationService } from '@services/conversation.service';
import { SERVER_EVENTS } from '@socket/events';
import {
  createMockConversationRepo,
  createMockMemberRepo,
  createMockMessageRepo,
  createMockAttachmentRepo,
  createMockReactionRepo,
  createMockReadStatusRepo,
  createMockProfileRepo,
  createMockUserRepo,
  createMockCloudinary,
  createMockEmitter,
  makeConversation,
  makeMember,
} from '@services/messaging/test-mocks';
import type { IConversationRepository } from '@interfaces/conversation-repository.interface';
import type { IConversationMemberRepository } from '@interfaces/conversation-member-repository.interface';
import type { IUserRepository } from '@interfaces/user-repository.interface';

function build(over: {
  conversationRepo?: Partial<IConversationRepository>;
  memberRepo?: Partial<IConversationMemberRepository>;
  userRepo?: Partial<IUserRepository>;
} = {}) {
  const conversationRepo = createMockConversationRepo(over.conversationRepo);
  const memberRepo = createMockMemberRepo(over.memberRepo);
  const messageRepo = createMockMessageRepo();
  const attachmentRepo = createMockAttachmentRepo();
  const reactionRepo = createMockReactionRepo();
  const readStatusRepo = createMockReadStatusRepo();
  const profileRepo = createMockProfileRepo();
  const userRepo = createMockUserRepo(over.userRepo);
  const cloudinary = createMockCloudinary();
  const emitter = createMockEmitter();
  const service = new ConversationService(
    conversationRepo,
    memberRepo,
    messageRepo,
    attachmentRepo,
    reactionRepo,
    readStatusRepo,
    profileRepo,
    userRepo,
    cloudinary,
    emitter,
  );
  return { service, conversationRepo, memberRepo, userRepo, emitter };
}

describe('ConversationService.createDirect', () => {
  it('rejects starting a conversation with yourself', async () => {
    const me = new Types.ObjectId().toString();
    const { service } = build();
    await expect(service.createDirect(me, me)).rejects.toMatchObject({ statusCode: 400 });
  });

  it('is idempotent — returns the existing direct room instead of creating a second', async () => {
    const me = new Types.ObjectId();
    const other = new Types.ObjectId();
    const existing = makeConversation({ type: 'direct' });
    const { service, conversationRepo, emitter } = build({
      conversationRepo: {
        findByDirectKey: vi.fn().mockResolvedValue(existing),
      },
      memberRepo: {
        listByConversationIds: vi.fn().mockResolvedValue([
          makeMember({ conversationId: existing._id, userId: me }),
          makeMember({ conversationId: existing._id, userId: other }),
        ]),
      },
      userRepo: { findById: vi.fn().mockResolvedValue({ id: other.toString() }) },
    });

    const dto = await service.createDirect(me.toString(), other.toString());
    expect(dto.id).toBe(existing.id);
    expect(conversationRepo.create).not.toHaveBeenCalled();
    expect(emitter.emitToUsers).not.toHaveBeenCalled();
  });
});

describe('ConversationService.createGroup', () => {
  it('creates the group, seeds members, and announces it to everyone', async () => {
    const me = new Types.ObjectId();
    const other = new Types.ObjectId();
    const group = makeConversation({ type: 'group', title: 'Design Squad', ownerId: me });
    const { service, conversationRepo, memberRepo, emitter } = build({
      conversationRepo: {
        create: vi.fn().mockResolvedValue(group),
        findById: vi.fn().mockResolvedValue(group),
      },
      memberRepo: {
        listByConversationIds: vi.fn().mockResolvedValue([
          makeMember({ conversationId: group._id, userId: me, role: 'owner' }),
          makeMember({ conversationId: group._id, userId: other }),
        ]),
      },
      userRepo: { findByIds: vi.fn().mockResolvedValue([{ id: other.toString() }]) },
    });

    const dto = await service.createGroup(me.toString(), { title: 'Design Squad', memberIds: [other.toString()] });
    expect(dto.title).toBe('Design Squad');
    expect(conversationRepo.create).toHaveBeenCalledOnce();
    expect(memberRepo.createMany).toHaveBeenCalledOnce();
    expect(emitter.emitToUsers).toHaveBeenCalledWith(expect.any(Array), SERVER_EVENTS.CONVERSATION_CREATED, expect.anything());
  });
});

describe('ConversationService group/delete rules', () => {
  it('refuses to "leave" a direct conversation', async () => {
    const conversation = makeConversation({ type: 'direct' });
    const { service } = build({
      conversationRepo: { findById: vi.fn().mockResolvedValue(conversation) },
      memberRepo: { findByConversationAndUser: vi.fn().mockResolvedValue(makeMember()) },
    });
    await expect(service.leaveConversation('u', conversation.id as string)).rejects.toMatchObject({ statusCode: 400 });
  });

  it('forbids a non-owner from deleting a group', async () => {
    const group = makeConversation({ type: 'group' });
    const { service } = build({
      conversationRepo: { findById: vi.fn().mockResolvedValue(group) },
      memberRepo: { findByConversationAndUser: vi.fn().mockResolvedValue(makeMember({ role: 'member' })) },
    });
    await expect(service.deleteConversation('u', group.id as string)).rejects.toMatchObject({ statusCode: 403 });
  });
});

describe('ConversationService.setFlags', () => {
  it('updates the caller’s per-conversation flags', async () => {
    const me = new Types.ObjectId();
    const conversation = makeConversation({ type: 'direct' });
    const membership = makeMember({ conversationId: conversation._id, userId: me });
    const { service, memberRepo } = build({
      conversationRepo: { findById: vi.fn().mockResolvedValue(conversation) },
      memberRepo: {
        findByConversationAndUser: vi.fn().mockResolvedValue(membership),
        listByConversationIds: vi.fn().mockResolvedValue([membership, makeMember({ conversationId: conversation._id })]),
      },
    });

    const dto = await service.setFlags(me.toString(), conversation.id as string, { isPinned: true });
    expect(memberRepo.updateFlags).toHaveBeenCalledWith(membership.id, { isPinned: true });
    expect(dto.id).toBe(conversation.id);
  });
});
