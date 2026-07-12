import { z } from 'zod';
import { commaSeparatedList } from '@utils/query-parsing';

const objectIdSchema = z.string().regex(/^[a-f0-9]{24}$/i, 'Invalid id');

/** .strict() prevents a client from setting service-managed fields (mediaCount, aggregateAiTags, likesCount, ...). */
export const createProjectSchema = z
  .object({
    title: z.string().min(2, 'Title must be at least 2 characters').max(150),
    description: z.string().max(3000).optional(),
    category: z.string().min(1, 'Category is required').max(100),
    subcategory: z.string().max(100).optional(),
    tags: z.array(z.string().min(1).max(40)).max(20).optional(),
    designProcess: z.string().max(5000).optional(),
    materialsUsed: z.array(z.string().min(1).max(100)).max(30).optional(),
    projectDate: z.coerce.date().optional(),
    visibility: z.enum(['public', 'private', 'draft']).optional(),
  })
  .strict();
export type CreateProjectDto = z.infer<typeof createProjectSchema>;

export const updateProjectSchema = createProjectSchema.partial();
export type UpdateProjectDto = z.infer<typeof updateProjectSchema>;

export const listPublicProjectsQuerySchema = z.object({
  q: z.string().max(200).optional(),
  category: z.string().max(100).optional(),
  subcategory: z.string().max(100).optional(),
  tags: z.string().optional().transform(commaSeparatedList),
  ownerUsername: z
    .string()
    .regex(/^[a-z0-9_]{3,30}$/)
    .optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
});
export type ListPublicProjectsQueryDto = z.infer<typeof listPublicProjectsQuerySchema>;

export const listMyProjectsQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
});

export const projectIdParamSchema = z.object({
  id: objectIdSchema,
});

export const mediaIdParamSchema = z.object({
  mediaId: objectIdSchema,
});

export const setThumbnailSchema = z
  .object({
    mediaId: objectIdSchema,
  })
  .strict();
export type SetThumbnailDto = z.infer<typeof setThumbnailSchema>;

export const reorderMediaSchema = z
  .object({
    mediaIds: z.array(objectIdSchema).min(1, 'At least one media id is required'),
  })
  .strict();
export type ReorderMediaDto = z.infer<typeof reorderMediaSchema>;
