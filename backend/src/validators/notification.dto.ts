import { z } from 'zod';
import { objectIdSchema, cursorPaginationQueryFields } from '@validators/shared.dto';

const categorySchema = z.enum([
  'auth',
  'feed',
  'portfolio',
  'jobs',
  'talentmatch',
  'recruiter',
  'peers',
  'messaging',
  'trendpulse',
  'mentor',
  'admin',
]);

export const listNotificationsQuerySchema = z.object({
  category: categorySchema.optional(),
  unreadOnly: z.coerce.boolean().optional(),
  archived: z.coerce.boolean().optional(),
  ...cursorPaginationQueryFields,
});
export type ListNotificationsQueryDto = z.infer<typeof listNotificationsQuerySchema>;

export const searchNotificationsQuerySchema = z.object({
  q: z.string().trim().min(1, 'A search term is required').max(100),
  ...cursorPaginationQueryFields,
});
export type SearchNotificationsQueryDto = z.infer<typeof searchNotificationsQuerySchema>;

export const notificationIdParamSchema = z.object({
  id: objectIdSchema,
});

export const updatePreferencesSchema = z
  .object({
    mutedCategories: z.array(categorySchema).max(categorySchema.options.length).optional(),
    realtimeEnabled: z.boolean().optional(),
  })
  .strict()
  .refine((data) => data.mutedCategories !== undefined || data.realtimeEnabled !== undefined, {
    message: 'At least one preference field is required',
  });
export type UpdatePreferencesDto = z.infer<typeof updatePreferencesSchema>;
