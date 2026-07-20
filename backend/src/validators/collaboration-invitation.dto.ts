import { z } from 'zod';
import { objectIdSchema, cursorPaginationQueryFields } from '@validators/shared.dto';

const COLLABORATION_ROLES = [
  'co_owner',
  'designer',
  'illustrator',
  'pattern_maker',
  'textile_specialist',
  'photographer',
  'stylist',
  'other',
] as const;

const INVITATION_STATUSES = ['pending', 'accepted', 'rejected', 'withdrawn'] as const;

export const sendInvitationSchema = z
  .object({
    inviteeId: objectIdSchema,
    role: z.enum(COLLABORATION_ROLES),
    customRoleLabel: z.string().max(60).optional(),
    message: z.string().max(1000).optional(),
  })
  .strict();
export type SendInvitationDto = z.infer<typeof sendInvitationSchema>;

export const invitationIdParamSchema = z.object({
  invitationId: objectIdSchema,
});

export const listInvitationsQuerySchema = z.object({
  status: z.enum(INVITATION_STATUSES).optional(),
  ...cursorPaginationQueryFields,
});

export const listCollaborationInvitationsQuerySchema = z.object({
  status: z.enum(INVITATION_STATUSES).optional(),
});
