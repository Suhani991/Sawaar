import { describe, it, expect, vi } from 'vitest';
import { Types } from 'mongoose';
import { ReadReceiptService } from '@services/read-receipt.service';
import { SERVER_EVENTS } from '@socket/events';
import {
  createMockReadStatusRepo,
  createMockMessageRepo,
  createMockMemberRepo,
  createMockEmitter,
  makeMessage,
  makeMember,
  makeReadStatus,
} from '@services/messaging/test-mocks';

function setup(messageOverrides = {}, readStatusOverrides = {}) {
  const conversationId = new Types.ObjectId();
  const message = makeMessage({ conversationId, createdAt: new Date('2024-01-02T00:00:00Z'), ...messageOverrides });
  const memberRepo = createMockMemberRepo({
    findByConversationAndUser: vi.fn().mockResolvedValue(makeMember()),
  });
  const messageRepo = createMockMessageRepo({ findById: vi.fn().mockResolvedValue(message) });
  const readStatusRepo = createMockReadStatusRepo({
    markRead: vi.fn().mockResolvedValue(makeReadStatus({ lastReadAt: message.createdAt })),
    ...readStatusOverrides,
  });
  const emitter = createMockEmitter();
  const service = new ReadReceiptService(readStatusRepo, messageRepo, memberRepo, emitter);
  return { service, conversationId: conversationId.toString(), message, readStatusRepo, emitter };
}

describe('ReadReceiptService', () => {
  it('advances the read mark and broadcasts a read receipt', async () => {
    const { service, conversationId, message, readStatusRepo, emitter } = setup();
    await service.markRead('user-1', conversationId, message.id as string);

    expect(readStatusRepo.markRead).toHaveBeenCalledOnce();
    expect(emitter.emitToConversation).toHaveBeenCalledWith(
      conversationId,
      SERVER_EVENTS.READ_RECEIPT,
      expect.objectContaining({ userId: 'user-1', lastReadMessageId: message.id }),
    );
  });

  it('is a no-op when the mark is already at or past the message (only advances)', async () => {
    const { service, conversationId, message, readStatusRepo, emitter } = setup(
      {},
      { findByConversationAndUser: vi.fn().mockResolvedValue(makeReadStatus({ lastReadAt: new Date('2024-01-03T00:00:00Z') })) },
    );
    await service.markRead('user-1', conversationId, message.id as string);

    expect(readStatusRepo.markRead).not.toHaveBeenCalled();
    expect(emitter.emitToConversation).not.toHaveBeenCalled();
  });

  it('404s when the message does not belong to the conversation', async () => {
    const { service, message } = setup();
    await expect(
      service.markRead('user-1', new Types.ObjectId().toString(), message.id as string),
    ).rejects.toMatchObject({ statusCode: 404 });
  });
});
