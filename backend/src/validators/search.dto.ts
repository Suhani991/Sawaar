import { z } from 'zod';
import { commaSeparatedList } from '@utils/query-parsing';
import { objectIdSchema, cursorPaginationQueryFields, paginationQueryFields } from '@validators/shared.dto';

const categorySchema = z.enum(['all', 'designers', 'portfolios', 'jobs', 'posts', 'collaborations']);

export const globalSearchQuerySchema = z.object({
  q: z.string().trim().min(1, 'A search query is required').max(200),
});
export type GlobalSearchQueryDto = z.infer<typeof globalSearchQuerySchema>;

export const searchDesignersQuerySchema = z.object({
  q: z.string().max(200).optional(),
  skills: z.string().optional().transform(commaSeparatedList),
  softwareSkills: z.string().optional().transform(commaSeparatedList),
  city: z.string().max(100).optional(),
  country: z.string().max(100).optional(),
  educationQuery: z.string().max(150).optional(),
  availability: z.enum(['available', 'busy', 'not_available']).optional(),
  minExperienceYears: z.coerce.number().nonnegative().optional(),
  ...cursorPaginationQueryFields,
});
export type SearchDesignersQueryDto = z.infer<typeof searchDesignersQuerySchema>;

export const searchPortfoliosQuerySchema = z.object({
  q: z.string().max(200).optional(),
  category: z.string().max(100).optional(),
  garmentType: z.string().max(100).optional(),
  style: z.string().max(100).optional(),
  fabric: z.string().max(100).optional(),
  color: z.string().max(50).optional(),
  season: z.string().max(50).optional(),
  occasion: z.string().max(100).optional(),
  pattern: z.string().max(100).optional(),
  styleSenseTag: z.string().max(50).optional(),
  minTrendScore: z.coerce.number().min(0).max(100).optional(),
  ...cursorPaginationQueryFields,
});
export type SearchPortfoliosQueryDto = z.infer<typeof searchPortfoliosQuerySchema>;

export const searchJobsQuerySchema = z.object({
  q: z.string().max(200).optional(),
  skill: z.string().max(50).optional(),
  category: z.string().max(100).optional(),
  type: z.enum(['full-time', 'part-time', 'freelance', 'internship']).optional(),
  experienceLevel: z.enum(['entry', 'mid', 'senior']).optional(),
  city: z.string().max(100).optional(),
  remote: z.coerce.boolean().optional(),
  minSalary: z.coerce.number().nonnegative().optional(),
  maxSalary: z.coerce.number().nonnegative().optional(),
  ...paginationQueryFields,
});
export type SearchJobsQueryDto = z.infer<typeof searchJobsQuerySchema>;

export const searchCollaborationsQuerySchema = z.object({
  q: z.string().max(200).optional(),
  skill: z.string().max(50).optional(),
  category: z.string().max(100).optional(),
  projectType: z.enum(['personal', 'commercial', 'competition', 'student', 'other']).optional(),
  sort: z.enum(['newest', 'popular']).optional(),
  hasOpenPositions: z.coerce.boolean().optional(),
  startingAfter: z.coerce.date().optional(),
  ...paginationQueryFields,
});
export type SearchCollaborationsQueryDto = z.infer<typeof searchCollaborationsQuerySchema>;

export const searchPostsQuerySchema = z.object({
  q: z.string().trim().min(1, 'A search query is required').max(200),
  ...cursorPaginationQueryFields,
});
export type SearchPostsQueryDto = z.infer<typeof searchPostsQuerySchema>;

export const autocompleteQuerySchema = z.object({
  q: z.string().trim().min(1).max(200),
  limit: z.coerce.number().int().positive().max(20).optional(),
});
export type AutocompleteQueryDto = z.infer<typeof autocompleteQuerySchema>;

export const keywordsQuerySchema = z.object({
  category: categorySchema.optional(),
  limit: z.coerce.number().int().positive().max(50).optional(),
});
export type KeywordsQueryDto = z.infer<typeof keywordsQuerySchema>;

export const suggestedFiltersQuerySchema = z.object({
  category: categorySchema,
});
export type SuggestedFiltersQueryDto = z.infer<typeof suggestedFiltersQuerySchema>;

export const discoveryLimitQuerySchema = z.object({
  limit: z.coerce.number().int().positive().max(50).optional(),
});
export type DiscoveryLimitQueryDto = z.infer<typeof discoveryLimitQuerySchema>;

export const historyQuerySchema = z.object({
  ...cursorPaginationQueryFields,
});
export type HistoryQueryDto = z.infer<typeof historyQuerySchema>;

export const historyIdParamSchema = z.object({
  id: objectIdSchema,
});

export const recordViewSchema = z
  .object({
    entityType: z.enum(['designer', 'recruiter', 'portfolio', 'job', 'post', 'collaboration']),
    entityId: objectIdSchema,
  })
  .strict();
export type RecordViewDto = z.infer<typeof recordViewSchema>;

export const createSavedSearchSchema = z
  .object({
    name: z.string().trim().min(1).max(100).optional(),
    category: categorySchema,
    query: z.string().trim().max(200).optional(),
    filters: z.record(z.string(), z.unknown()).optional(),
  })
  .strict();
export type CreateSavedSearchDto = z.infer<typeof createSavedSearchSchema>;

export const savedSearchIdParamSchema = z.object({
  id: objectIdSchema,
});
