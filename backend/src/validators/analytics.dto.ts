import { z } from 'zod';
import { objectIdSchema } from '@validators/shared.dto';

/** Route param for the admin-only "view another user's analytics" variant of each dashboard endpoint. */
export const analyticsIdParamSchema = z.object({ id: objectIdSchema });

export const exportQuerySchema = z.object({
  format: z.enum(['csv', 'pdf']).default('csv'),
});
export type ExportQueryDto = z.infer<typeof exportQuerySchema>;
