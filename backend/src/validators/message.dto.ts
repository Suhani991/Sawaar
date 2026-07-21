import { z } from 'zod';
import { objectIdSchema, cursorPaginationQueryFields } from '@validators/shared.dto';

const sharePreviewSchema = z
  .object({
    kind: z.enum(['portfolio', 'job', 'collaboration', 'ai_analysis']),
    refId: z.string().min(1).max(100),
    title: z.string().trim().min(1).max(200),
    subtitle: z.string().max(300).optional(),
    imageUrl: z.string().url().optional(),
  })
  .strict();

export const sendMessageSchema = z
  .object({
    text: z.string().trim().min(1).max(5000).optional(),
    replyToId: objectIdSchema.optional(),
    sharePreview: sharePreviewSchema.optional(),
  })
  .strict()
  .refine((data) => Boolean(data.text) || Boolean(data.sharePreview), {
    message: 'A message must have text or shared content',
  });
export type SendMessageDto = z.infer<typeof sendMessageSchema>;

/** Body for the multipart attachment endpoint — files come via multer, these are the extra text fields. */
export const attachmentMessageBodySchema = z.object({
  text: z.string().trim().max(5000).optional(),
  replyToId: objectIdSchema.optional(),
});
export type AttachmentMessageBodyDto = z.infer<typeof attachmentMessageBodySchema>;

export const editMessageSchema = z
  .object({
    text: z.string().trim().min(1, 'Message text cannot be empty').max(5000),
  })
  .strict();
export type EditMessageDto = z.infer<typeof editMessageSchema>;

export const forwardMessageSchema = z
  .object({
    conversationId: objectIdSchema,
  })
  .strict();
export type ForwardMessageDto = z.infer<typeof forwardMessageSchema>;

export const reactionSchema = z
  .object({
    emoji: z.string().trim().min(1).max(16),
  })
  .strict();
export type ReactionDto = z.infer<typeof reactionSchema>;

export const markReadSchema = z
  .object({
    messageId: objectIdSchema,
  })
  .strict();
export type MarkReadDto = z.infer<typeof markReadSchema>;

export const messageIdParamSchema = z.object({
  messageId: objectIdSchema,
});

export const listMessagesQuerySchema = z.object({
  ...cursorPaginationQueryFields,
});

export const searchMessagesQuerySchema = z.object({
  q: z.string().trim().min(1, 'A search term is required').max(100),
  ...cursorPaginationQueryFields,
});
