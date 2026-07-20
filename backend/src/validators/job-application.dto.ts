import { z } from 'zod';
import { objectIdSchema, cursorPaginationQueryFields } from '@validators/shared.dto';

export const applicationIdParamSchema = z.object({
  applicationId: objectIdSchema,
});

export const createApplicationSchema = z
  .object({
    coverNote: z.string().max(2000).optional(),
    attachedPortfolioProjectId: objectIdSchema.optional(),
  })
  .strict();
export type CreateApplicationDto = z.infer<typeof createApplicationSchema>;

const APPLICATION_STATUSES = [
  'applied',
  'under_review',
  'shortlisted',
  'interview_scheduled',
  'offer_extended',
  'accepted',
  'rejected',
] as const;

export const updateApplicationStatusSchema = z
  .object({
    status: z.enum(APPLICATION_STATUSES).optional(),
    interviewStatus: z.enum(['not_scheduled', 'scheduled', 'completed', 'cancelled']).optional(),
    interviewAt: z.coerce.date().nullable().optional(),
    notes: z.string().max(2000).optional(),
  })
  .strict();
export type UpdateApplicationStatusDto = z.infer<typeof updateApplicationStatusSchema>;

export const listApplicantsQuerySchema = z.object({
  status: z.enum(APPLICATION_STATUSES).optional(),
  ...cursorPaginationQueryFields,
});

export const applicationFeedQuerySchema = z.object({
  ...cursorPaginationQueryFields,
});
