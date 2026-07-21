import { messageService } from '@services/message.service';
import { readReceiptService } from '@services/read-receipt.service';
import { CLIENT_EVENTS } from '@socket/events';
import { sendMessageSocketSchema, readReceiptSchema } from '@socket/validation';
import {
  TokenBucket,
  MESSAGE_BUCKET_CAPACITY,
  MESSAGE_BUCKET_REFILL_PER_SECOND,
} from '@socket/socket-rate-limiter';
import { ackOk, ackError, errorMessage, type Ack } from '@socket/handlers/ack';
import type { AppSocket } from '@socket/auth';

/**
 * Message write-path events. `sendMessage` persists + broadcasts through
 * MessageService (the same path REST attachment uploads use) and acks the
 * created DTO back to the sender; read/delivered advance the receipt marks.
 */
export function registerMessageHandlers(socket: AppSocket): void {
  const userId = socket.data.userId;
  const bucket = new TokenBucket(MESSAGE_BUCKET_CAPACITY, MESSAGE_BUCKET_REFILL_PER_SECOND);

  socket.on(CLIENT_EVENTS.SEND_MESSAGE, async (raw: unknown, ack: Ack) => {
    if (!bucket.tryConsume()) {
      ackError(ack, 'You are sending messages too quickly — slow down');
      return;
    }
    const parsed = sendMessageSocketSchema.safeParse(raw);
    if (!parsed.success) {
      ackError(ack, 'Invalid message payload');
      return;
    }
    try {
      const dto = await messageService.sendMessage(userId, parsed.data.conversationId, {
        text: parsed.data.text,
        replyToId: parsed.data.replyToId,
      });
      ackOk(ack, dto);
    } catch (err) {
      ackError(ack, errorMessage(err));
    }
  });

  socket.on(CLIENT_EVENTS.MESSAGE_READ, async (raw: unknown, ack: Ack) => {
    const parsed = readReceiptSchema.safeParse(raw);
    if (!parsed.success) {
      ackError(ack, 'Invalid payload');
      return;
    }
    try {
      await readReceiptService.markRead(userId, parsed.data.conversationId, parsed.data.messageId);
      ackOk(ack);
    } catch (err) {
      ackError(ack, errorMessage(err));
    }
  });

  socket.on(CLIENT_EVENTS.MESSAGE_DELIVERED, async (raw: unknown, ack: Ack) => {
    const parsed = readReceiptSchema.safeParse(raw);
    if (!parsed.success) {
      ackError(ack, 'Invalid payload');
      return;
    }
    try {
      await readReceiptService.markDelivered(userId, parsed.data.conversationId, parsed.data.messageId);
      ackOk(ack);
    } catch (err) {
      ackError(ack, errorMessage(err));
    }
  });
}
