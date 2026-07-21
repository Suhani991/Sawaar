import { z } from 'zod';
import { objectIdSchema } from '@validators/shared.dto';

export const createDirectSchema = z
  .object({
    userId: objectIdSchema,
  })
  .strict();
export type CreateDirectDto = z.infer<typeof createDirectSchema>;

export const createGroupSchema = z
  .object({
    title: z.string().trim().min(1, 'A group title is required').max(120),
    memberIds: z.array(objectIdSchema).min(1, 'Add at least one member').max(100),
    collaborationId: objectIdSchema.optional(),
  })
  .strict();
export type CreateGroupDto = z.infer<typeof createGroupSchema>;

export const updateGroupSchema = z
  .object({
    title: z.string().trim().min(1).max(120).optional(),
  })
  .strict();
export type UpdateGroupDto = z.infer<typeof updateGroupSchema>;

export const addMembersSchema = z
  .object({
    memberIds: z.array(objectIdSchema).min(1).max(100),
  })
  .strict();
export type AddMembersDto = z.infer<typeof addMembersSchema>;

export const transferOwnershipSchema = z
  .object({
    userId: objectIdSchema,
  })
  .strict();
export type TransferOwnershipDto = z.infer<typeof transferOwnershipSchema>;

export const memberFlagsSchema = z
  .object({
    isPinned: z.boolean().optional(),
    isArchived: z.boolean().optional(),
    isMuted: z.boolean().optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, { message: 'Provide at least one flag to update' });
export type MemberFlagsDto = z.infer<typeof memberFlagsSchema>;

export const conversationIdParamSchema = z.object({
  id: objectIdSchema,
});

export const conversationMemberParamSchema = z.object({
  id: objectIdSchema,
  userId: objectIdSchema,
});

export const listConversationsQuerySchema = z.object({
  includeArchived: z.coerce.boolean().optional(),
});

export const searchQuerySchema = z.object({
  q: z.string().trim().min(1, 'A search term is required').max(100),
});

export const sharedFilesQuerySchema = z.object({
  type: z.enum(['image', 'video', 'raw']).optional(),
  limit: z.coerce.number().int().positive().max(200).optional(),
});

export const presenceQuerySchema = z.object({
  userIds: z
    .string()
    .min(1)
    .transform((value) => value.split(',').map((id) => id.trim()).filter(Boolean))
    .pipe(z.array(objectIdSchema).min(1).max(100)),
});
