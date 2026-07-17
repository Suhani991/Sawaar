import { z } from 'zod';
import { POST_TYPES } from '@models/post.model';
import { objectIdSchema, cursorPaginationQueryFields } from '@validators/shared.dto';

export const createPostSchema = z
  .object({
    postType: z.enum(POST_TYPES),
    text: z.string().max(3000).optional(),
    hashtags: z.array(z.string().min(1).max(50)).max(30).optional(),
    linkedPortfolioProjectId: objectIdSchema.optional(),
    visibility: z.enum(['public', 'followers']).optional(),
    status: z.enum(['draft', 'published']).optional(),
  })
  .strict();
export type CreatePostDto = z.infer<typeof createPostSchema>;

export const updatePostSchema = createPostSchema.omit({ status: true }).partial();
export type UpdatePostDto = z.infer<typeof updatePostSchema>;

export const postIdParamSchema = z.object({
  id: objectIdSchema,
});

export const feedQuerySchema = z.object({
  ...cursorPaginationQueryFields,
});

export const searchPostsQuerySchema = z.object({
  q: z.string().min(1, 'A search query is required').max(200),
  ...cursorPaginationQueryFields,
});
