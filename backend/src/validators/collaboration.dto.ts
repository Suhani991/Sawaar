import { z } from 'zod';
import { objectIdSchema, paginationQueryFields } from '@validators/shared.dto';

const timelineSchema = z
  .object({
    startDate: z.coerce.date().optional(),
    endDate: z.coerce.date().optional(),
  })
  .strict();

/** .strict() prevents a client from setting service-managed fields (membersCount, status, ...). */
export const createCollaborationSchema = z
  .object({
    title: z.string().min(2, 'Title must be at least 2 characters').max(150),
    description: z.string().min(1, 'Description is required').max(3000),
    requiredSkills: z.array(z.string().min(1).max(50)).max(30).optional(),
    category: z.string().min(1, 'Category is required').max(100),
    projectType: z.enum(['personal', 'commercial', 'competition', 'student', 'other']).optional(),
    timeline: timelineSchema.optional(),
    expectedDeliverables: z.array(z.string().min(1).max(200)).max(20).optional(),
    visibility: z.enum(['public', 'private']).optional(),
    maxTeamSize: z.coerce.number().int().min(1).max(50).optional(),
  })
  .strict();
export type CreateCollaborationDto = z.infer<typeof createCollaborationSchema>;

export const updateCollaborationSchema = createCollaborationSchema.partial();
export type UpdateCollaborationDto = z.infer<typeof updateCollaborationSchema>;

export const listPublicCollaborationsQuerySchema = z.object({
  q: z.string().max(200).optional(),
  skill: z.string().max(50).optional(),
  category: z.string().max(100).optional(),
  projectType: z.enum(['personal', 'commercial', 'competition', 'student', 'other']).optional(),
  sort: z.enum(['newest', 'popular']).optional(),
  ...paginationQueryFields,
});
export type ListPublicCollaborationsQueryDto = z.infer<typeof listPublicCollaborationsQuerySchema>;

export const listMyCollaborationsQuerySchema = z.object({
  ...paginationQueryFields,
});

export const collaborationIdParamSchema = z.object({
  id: objectIdSchema,
});

export const memberIdParamSchema = z.object({
  id: objectIdSchema,
  memberId: objectIdSchema,
});
