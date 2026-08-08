import { z } from 'zod';
import { objectIdSchema, cursorPaginationQueryFields } from '@validators/shared.dto';

// `z.coerce.boolean()` runs the raw query-string value through `Boolean(...)`,
// and `Boolean('false')` is `true` — any non-empty string coerces truthy. A
// literal `?archived=false` therefore came back as `archived: true`, which
// silently filtered the inbox down to archived-only (empty) results. Query
// params only ever arrive as the literal strings `'true'`/`'false'`, so an
// enum + transform is the correct coercion here, not `Boolean()`.
const strictBooleanQuery = z.enum(['true', 'false']).transform((value) => value === 'true');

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
  unreadOnly: strictBooleanQuery.optional(),
  archived: strictBooleanQuery.optional(),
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
