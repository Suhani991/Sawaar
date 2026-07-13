import { z } from 'zod';
import { objectIdSchema, paginationQueryFields } from '@validators/shared.dto';

export const recommendationIdParamSchema = z.object({
  id: objectIdSchema,
});

export const listRecommendationsQuerySchema = z.object({
  minScore: z.coerce.number().min(0).max(100).optional(),
  interviewPriority: z.enum(['high', 'medium', 'low']).optional(),
  sort: z.enum(['score', 'rank', 'computedAt']).default('score'),
  ...paginationQueryFields,
});
export type ListRecommendationsQueryDto = z.infer<typeof listRecommendationsQuerySchema>;
