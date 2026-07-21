import { describe, it, expect, vi } from 'vitest';
import { Types } from 'mongoose';
import { MessageService } from '@services/message.service';
import { SERVER_EVENTS } from '@socket/events';
import {
  createMockMessageRepo,
  createMockAttachmentRepo,
  createMockReactionRepo,
  createMockConversationRepo,
  createMockMemberRepo,
  createMockReadStatusRepo,
  createMockProfileRepo,
  createMockUserRepo,
  createMockCloudinary,
  createMockEmitter,
  makeMessage,
  makeMember,
} from '@services/messaging/test-mocks';
import type { IMessageRepository } from '@interfaces/message-repository.interface';
import type { IMessageReactionRepository } from '@interfaces/message-reaction-repository.interface';

interface Overrides {
  messageRepo?: Partial<IMessageRepository>;
  reactionRepo?: Partial<IMessageReactionRepository>;
  member?: ReturnType<typeof makeMember> | null;
}

function build(overrides: Overrides = {}) {
  const memberRepo = createMockMemberRepo({
    findByConversationAndUser: vi
      .fn()
      .mockResolvedValue(overrides.member === undefined ? makeMember({ role: 'member' }) : overrides.member),
    listByConversation: vi.fn().mockResolvedValue([makeMember(), makeMember()]),
  });
  const messageRepo = createMockMessageRepo(overrides.messageRepo);
  const attachmentRepo = createMockAttachmentRepo();
  const reactionRepo = createMockReactionRepo(overrides.reactionRepo);
  const conversationRepo = createMockConversationRepo();
  const readStatusRepo = createMockReadStatusRepo();
  const profileRepo = createMockProfileRepo();
  const userRepo = createMockUserRepo();
  const cloudinary = createMockCloudinary();
  const emitter = createMockEmitter();

  const service = new MessageService(
    messageRepo,
    attachmentRepo,
    reactionRepo,
    conversationRepo,
    memberRepo,
    readStatusRepo,
    profileRepo,
    userRepo,
    cloudinary,
    emitter,
  );
  return { service, messageRepo, attachmentRepo, reactionRepo, conversationRepo, readStatusRepo, emitter };
}

describe('MessageService.sendMessage', () => {
  it('persists a text message, updates the preview, and fans out both realtime events', async () => {
    const conversationId = new Types.ObjectId();
    const created = makeMessage({ conversationId, text: 'hello there' });
    const { service, messageRepo, conversationRepo, readStatusRepo, emitter } = build({
      messageRepo: { create: vi.fn().mockResolvedValue(created) },
    });

    const dto = await service.sendMessage(new Types.ObjectId().toString(), conversationId.toString(), { text: 'hello there' });

    expect(dto.text).toBe('hello there');
    expect(messageRepo.create).toHaveBeenCalledOnce();
    expect(conversationRepo.setLastMessage).toHaveBeenCalledOnce();
    expect(readStatusRepo.markRead).toHaveBeenCalledOnce(); // sender auto-read
    expect(emitter.emitToConversation).toHaveBeenCalledWith(
      conversationId.toString(),
      SERVER_EVENTS.RECEIVE_MESSAGE,
      expect.objectContaining({ text: 'hello there' }),
    );
    expect(emitter.emitToUsers).toHaveBeenCalledWith(
      expect.any(Array),
      SERVER_EVENTS.CONVERSATION_UPDATED,
      expect.objectContaining({ conversationId: conversationId.toString() }),
    );
  });

  it('rejects an empty message (no text and no share)', async () => {
    const { service } = build();
    await expect(service.sendMessage('sender-1', new Types.ObjectId().toString(), {})).rejects.toMatchObject({
      statusCode: 400,
    });
  });

  it('404s when the sender is not a member of the conversation', async () => {
    const { service } = build({ member: null });
    await expect(
      service.sendMessage('sender-1', new Types.ObjectId().toString(), { text: 'hi' }),
    ).rejects.toMatchObject({ statusCode: 404 });
  });
});

describe('MessageService.toggleReaction', () => {
  it('adds a reaction when none exists and broadcasts the new summary', async () => {
    const conversationId = new Types.ObjectId();
    const message = makeMessage({ conversationId });
    const reactionRow = { id: 'r1', emoji: '🔥', userId: new Types.ObjectId() };
    const { service, reactionRepo, emitter } = build({
      messageRepo: { findById: vi.fn().mockResolvedValue(message) },
      reactionRepo: {
        findByMessageUserEmoji: vi.fn().mockResolvedValue(null),
        listByMessageIds: vi.fn().mockResolvedValue([reactionRow]),
      },
    });

    const summary = await service.toggleReaction(new Types.ObjectId().toString(), message.id as string, '🔥');

    expect(reactionRepo.create).toHaveBeenCalledOnce();
    expect(summary).toEqual([expect.objectContaining({ emoji: '🔥', count: 1 })]);
    expect(emitter.emitToConversation).toHaveBeenCalledWith(
      conversationId.toString(),
      SERVER_EVENTS.MESSAGE_REACTION,
      expect.objectContaining({ messageId: message.id }),
    );
  });

  it('removes the reaction when it already exists (toggle off)', async () => {
    const message = makeMessage();
    const { service, reactionRepo } = build({
      messageRepo: { findById: vi.fn().mockResolvedValue(message) },
      reactionRepo: {
        findByMessageUserEmoji: vi.fn().mockResolvedValue({ id: 'existing' }),
        listByMessageIds: vi.fn().mockResolvedValue([]),
      },
    });

    await service.toggleReaction('sender-1', message.id as string, '🔥');
    expect(reactionRepo.deleteById).toHaveBeenCalledWith('existing');
    expect(reactionRepo.create).not.toHaveBeenCalled();
  });
});

describe('MessageService edit/delete authorization', () => {
  it('forbids editing a message you did not send', async () => {
    const message = makeMessage({ senderId: new Types.ObjectId() });
    const { service } = build({ messageRepo: { findById: vi.fn().mockResolvedValue(message) } });
    await expect(service.editMessage('someone-else', message.id as string, 'edited')).rejects.toMatchObject({
      statusCode: 403,
    });
  });

  it('lets the sender soft-delete their message and broadcasts the deletion', async () => {
    const conversationId = new Types.ObjectId();
    const senderId = new Types.ObjectId();
    const message = makeMessage({ conversationId, senderId });
    const { service, messageRepo, emitter } = build({
      member: makeMember({ role: 'member', userId: senderId }),
      messageRepo: {
        findById: vi.fn().mockResolvedValue(message),
        softDelete: vi.fn().mockResolvedValue(makeMessage({ _id: message._id, conversationId, senderId, isDeleted: true })),
      },
    });

    await service.deleteMessage(senderId.toString(), message.id as string);
    expect(messageRepo.softDelete).toHaveBeenCalledWith(message.id);
    expect(emitter.emitToConversation).toHaveBeenCalledWith(
      conversationId.toString(),
      SERVER_EVENTS.MESSAGE_DELETED,
      expect.objectContaining({ messageId: message.id }),
    );
  });

  it('forbids a non-sender plain member from deleting someone else’s message', async () => {
    const message = makeMessage({ senderId: new Types.ObjectId() });
    const { service } = build({
      member: makeMember({ role: 'member' }),
      messageRepo: { findById: vi.fn().mockResolvedValue(message) },
    });
    await expect(service.deleteMessage('another-user', message.id as string)).rejects.toMatchObject({
      statusCode: 403,
    });
  });
});
