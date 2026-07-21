import { z } from 'zod';
import { objectIdSchema } from '@validators/shared.dto';

/**
 * Zod schemas for inbound socket payloads. Socket events skip the REST
 * validateRequest middleware, so they're validated here before a handler
 * touches a service — same input-sanitization guarantee, different transport.
 */
export const joinConversationSchema = z.object({
  conversationId: objectIdSchema,
});

export const sendMessageSocketSchema = z.object({
  conversationId: objectIdSchema,
  text: z.string().trim().min(1).max(5000).optional(),
  replyToId: objectIdSchema.optional(),
});

export const typingSchema = z.object({
  conversationId: objectIdSchema,
});

export const readReceiptSchema = z.object({
  conversationId: objectIdSchema,
  messageId: objectIdSchema,
});
