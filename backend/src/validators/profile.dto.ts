import { z } from 'zod';
import { commaSeparatedList } from '@utils/query-parsing';
import { objectIdSchema, paginationQueryFields } from '@validators/shared.dto';

const urlSchema = z.string().url('Must be a valid URL');
const phoneSchema = z.string().regex(/^[0-9+\-\s()]{7,20}$/, 'Invalid phone number');

const socialLinksSchema = z
  .object({
    website: urlSchema.optional(),
    instagram: urlSchema.optional(),
    linkedin: urlSchema.optional(),
    behance: urlSchema.optional(),
  })
  .strict();

const experienceEntrySchema = z
  .object({
    title: z.string().min(1).max(150),
    company: z.string().min(1).max(150),
    from: z.coerce.date(),
    to: z.coerce.date().optional(),
    description: z.string().max(1000).optional(),
  })
  .strict();

const educationEntrySchema = z
  .object({
    institute: z.string().min(1).max(150),
    degree: z.string().min(1).max(150),
    from: z.coerce.date(),
    to: z.coerce.date().optional(),
  })
  .strict();

const companyInfoSchema = z
  .object({
    name: z.string().max(150).optional(),
    industry: z.string().max(100).optional(),
    website: urlSchema.optional(),
    description: z.string().max(2000).optional(),
  })
  .strict();

const locationSchema = z
  .object({
    city: z.string().max(100).optional(),
    country: z.string().max(100).optional(),
  })
  .strict();

export const createProfileSchema = z
  .object({
    profileType: z.enum(['designer', 'recruiter', 'brand']),
    displayName: z.string().min(2, 'Display name must be at least 2 characters').max(100),
  })
  .strict();
export type CreateProfileDto = z.infer<typeof createProfileSchema>;

/**
 * .strict() rejects unknown fields — this is a deliberate mass-assignment
 * guard: without it, a client could smuggle `followersCount`,
 * `portfolioProjectsCount`, `photoUrl`, etc. into the update payload and have
 * them silently accepted by Mongoose's $set. Those fields are service-managed
 * only (see UpdateProfileInput in the repository interface).
 */
export const updateProfileSchema = z
  .object({
    profileType: z.enum(['designer', 'recruiter', 'brand']).optional(),
    displayName: z.string().min(2).max(100).optional(),
    headline: z.string().max(150).optional(),
    bio: z.string().max(1000).optional(),
    phone: phoneSchema.optional(),
    location: locationSchema.optional(),
    skills: z.array(z.string().min(1).max(50)).max(30).optional(),
    softwareSkills: z.array(z.string().min(1).max(50)).max(30).optional(),
    experience: z.array(experienceEntrySchema).max(20).optional(),
    education: z.array(educationEntrySchema).max(20).optional(),
    socialLinks: socialLinksSchema.optional(),
    company: companyInfoSchema.optional(),
    careerGoals: z.string().max(1000).optional(),
    jobInterests: z.array(z.string().min(1).max(100)).max(10).optional(),
    availability: z.enum(['available', 'busy', 'not_available']).optional(),
  })
  .strict();
export type UpdateProfileDto = z.infer<typeof updateProfileSchema>;

export const searchProfilesQuerySchema = z.object({
  q: z.string().max(200).optional(),
  profileType: z.enum(['designer', 'recruiter', 'brand']).optional(),
  skills: z.string().optional().transform(commaSeparatedList),
  city: z.string().max(100).optional(),
  country: z.string().max(100).optional(),
  ...paginationQueryFields,
});
export type SearchProfilesQueryDto = z.infer<typeof searchProfilesQuerySchema>;

export const usernameParamSchema = z.object({
  username: z.string().regex(/^[a-z0-9_]{3,30}$/, 'Invalid username'),
});

export const userIdParamSchema = z.object({
  userId: objectIdSchema,
});
