import { z } from 'zod';
import { MENTOR_TASKS } from '@models/mentor-recommendation.model';
import { objectIdSchema, paginationQueryFields } from '@validators/shared.dto';

/**
 * Prompt validation. The length cap is a real control, not decoration: it bounds
 * both the token bill and how much attacker-controlled text can reach the model.
 */
export const chatSchema = z
  .object({
    message: z
      .string()
      .trim()
      .min(1, 'Ask Style Mentor something')
      .max(2000, 'Message is too long — keep it under 2000 characters'),
    conversationId: objectIdSchema.optional(),
  })
  .strict();
export type ChatDto = z.infer<typeof chatSchema>;

export const runTaskSchema = z
  .object({
    projectId: objectIdSchema.optional(),
    force: z.boolean().optional(),
  })
  .strict();
export type RunTaskDto = z.infer<typeof runTaskSchema>;

export const taskParamSchema = z.object({
  task: z.enum(MENTOR_TASKS),
});

export const conversationIdParamSchema = z.object({
  id: objectIdSchema,
});

export const listConversationsQuerySchema = z.object({
  ...paginationQueryFields,
});
