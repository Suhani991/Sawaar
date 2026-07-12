import { z } from 'zod';
import { objectIdSchema } from '@validators/shared.dto';

const locationSchema = z
  .object({
    city: z.string().max(100).optional(),
    country: z.string().max(100).optional(),
    remote: z.boolean().optional(),
  })
  .strict();

const salaryRangeSchema = z
  .object({
    min: z.number().nonnegative().optional(),
    max: z.number().nonnegative().optional(),
    currency: z.string().max(10).optional(),
  })
  .strict();

/** .strict() prevents a client from setting service-managed fields (applicationsCount, ...). */
export const createJobSchema = z
  .object({
    title: z.string().min(2, 'Title must be at least 2 characters').max(150),
    companyName: z.string().max(150).optional(),
    description: z.string().min(1, 'Description is required').max(5000),
    category: z.string().min(1, 'Category is required').max(100),
    requiredSkills: z.array(z.string().min(1).max(50)).max(30).optional(),
    preferredSkills: z.array(z.string().min(1).max(50)).max(30).optional(),
    experienceLevel: z.enum(['entry', 'mid', 'senior']).optional(),
    location: locationSchema.optional(),
    type: z.enum(['full-time', 'part-time', 'freelance', 'internship']),
    salaryRange: salaryRangeSchema.optional(),
    deadline: z.coerce.date().optional(),
    status: z.enum(['open', 'closed', 'draft']).optional(),
  })
  .strict();
export type CreateJobDto = z.infer<typeof createJobSchema>;

export const updateJobSchema = createJobSchema.partial();
export type UpdateJobDto = z.infer<typeof updateJobSchema>;

export const listPublicJobsQuerySchema = z.object({
  q: z.string().max(200).optional(),
  skill: z.string().max(50).optional(),
  category: z.string().max(100).optional(),
  type: z.enum(['full-time', 'part-time', 'freelance', 'internship']).optional(),
  city: z.string().max(100).optional(),
  remote: z.coerce.boolean().optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
});
export type ListPublicJobsQueryDto = z.infer<typeof listPublicJobsQuerySchema>;

export const listMyJobsQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
});

export const jobIdParamSchema = z.object({
  id: objectIdSchema,
});
