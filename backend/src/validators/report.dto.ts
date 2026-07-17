import { z } from 'zod';
import { objectIdSchema } from '@validators/shared.dto';

export const createReportSchema = z
  .object({
    targetType: z.enum(['user', 'post', 'portfolioProject', 'job', 'comment']),
    targetId: objectIdSchema,
    reason: z.enum(['spam', 'harassment', 'inappropriate_content', 'fake_profile', 'other']),
    details: z.string().max(1000).optional(),
  })
  .strict();
export type CreateReportDto = z.infer<typeof createReportSchema>;
