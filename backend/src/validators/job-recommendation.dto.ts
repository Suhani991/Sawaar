import { z } from 'zod';
import { objectIdSchema } from '@validators/shared.dto';

export const recommendationIdParamSchema = z.object({
  id: objectIdSchema,
});

export const listRecommendationsQuerySchema = z.object({
  minScore: z.coerce.number().min(0).max(100).optional(),
  interviewPriority: z.enum(['high', 'medium', 'low']).optional(),
  sort: z.enum(['score', 'rank', 'computedAt']).default('score'),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
});
export type ListRecommendationsQueryDto = z.infer<typeof listRecommendationsQuerySchema>;
