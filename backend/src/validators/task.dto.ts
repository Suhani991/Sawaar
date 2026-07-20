import { z } from 'zod';
import { objectIdSchema } from '@validators/shared.dto';

export const createTaskSchema = z
  .object({
    title: z.string().min(1, 'Title is required').max(150),
    description: z.string().max(3000).optional(),
    assignedMemberId: objectIdSchema.optional(),
    priority: z.enum(['low', 'medium', 'high', 'urgent']).optional(),
    dueDate: z.coerce.date().optional(),
    status: z.enum(['todo', 'in_progress', 'review', 'completed']).optional(),
  })
  .strict();
export type CreateTaskDto = z.infer<typeof createTaskSchema>;

export const updateTaskSchema = createTaskSchema.partial();
export type UpdateTaskDto = z.infer<typeof updateTaskSchema>;

export const updateTaskStatusSchema = z
  .object({
    status: z.enum(['todo', 'in_progress', 'review', 'completed']),
  })
  .strict();
export type UpdateTaskStatusDto = z.infer<typeof updateTaskStatusSchema>;

export const taskIdParamSchema = z.object({
  taskId: objectIdSchema,
});

export const createTaskCommentSchema = z
  .object({
    text: z.string().min(1, 'Comment text is required').max(1000),
  })
  .strict();
export type CreateTaskCommentDto = z.infer<typeof createTaskCommentSchema>;

export const commentIdParamSchema = z.object({
  commentId: objectIdSchema,
});

export const attachmentIdParamSchema = z.object({
  attachmentId: objectIdSchema,
});
