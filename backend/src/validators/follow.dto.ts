import { z } from 'zod';
import { objectIdSchema } from '@validators/shared.dto';

export const userIdParamSchema = z.object({
  userId: objectIdSchema,
});
