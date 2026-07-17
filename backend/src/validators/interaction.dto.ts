import { z } from 'zod';
import { objectIdSchema, cursorPaginationQueryFields } from '@validators/shared.dto';

export const targetIdParamSchema = z.object({
  id: objectIdSchema,
});

export const commentIdParamSchema = z.object({
  commentId: objectIdSchema,
});

export const createCommentSchema = z
  .object({
    text: z.string().min(1, 'Comment text is required').max(1000),
    parentCommentId: objectIdSchema.optional(),
  })
  .strict();
export type CreateCommentDto = z.infer<typeof createCommentSchema>;

export const updateCommentSchema = z
  .object({
    text: z.string().min(1, 'Comment text is required').max(1000),
  })
  .strict();
export type UpdateCommentDto = z.infer<typeof updateCommentSchema>;

export const commentFeedQuerySchema = z.object({
  ...cursorPaginationQueryFields,
});

export const bookmarkFeedQuerySchema = z.object({
  targetType: z.enum(['post', 'portfolioProject', 'job']).optional(),
  ...cursorPaginationQueryFields,
});
