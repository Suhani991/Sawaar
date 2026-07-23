import { z } from 'zod';
import { UserRole } from '@sawaar/shared';
import { objectIdSchema, cursorPaginationQueryFields, paginationQueryFields } from '@validators/shared.dto';

export const userIdParamSchema = z.object({ id: objectIdSchema });

export const adminUserFiltersQuerySchema = z.object({
  role: z.nativeEnum(UserRole).optional(),
  isSuspended: z.coerce.boolean().optional(),
  isVerified: z.coerce.boolean().optional(),
  q: z.string().max(200).optional(),
  ...paginationQueryFields,
});
export type AdminUserFiltersQueryDto = z.infer<typeof adminUserFiltersQuerySchema>;

export const suspendUserSchema = z.object({
  reason: z.string().trim().max(500).optional(),
});
export type SuspendUserDto = z.infer<typeof suspendUserSchema>;

export const setVerifiedSchema = z.object({
  isVerified: z.boolean(),
});
export type SetVerifiedDto = z.infer<typeof setVerifiedSchema>;

export const assignRoleSchema = z.object({
  role: z.nativeEnum(UserRole),
});
export type AssignRoleDto = z.infer<typeof assignRoleSchema>;

// ---- Content Moderation ----

export const moderationTargetParamSchema = z.object({
  targetType: z.enum(['post', 'comment', 'portfolioProject', 'collaboration']),
  targetId: objectIdSchema,
});

export const moderateContentSchema = z.object({
  action: z.enum(['hide', 'remove', 'restore']),
  reportId: objectIdSchema.optional(),
  note: z.string().trim().max(1000).optional(),
});
export type ModerateContentDto = z.infer<typeof moderateContentSchema>;

// ---- Job Moderation ----

export const paginationQuerySchema = z.object({ ...paginationQueryFields });
export type PaginationQueryDto = z.infer<typeof paginationQuerySchema>;

export const jobApplicationsQuerySchema = z.object({ ...cursorPaginationQueryFields });
export type JobApplicationsQueryDto = z.infer<typeof jobApplicationsQuerySchema>;

export const moderationFeedQuerySchema = z.object({ ...cursorPaginationQueryFields });
export type ModerationFeedQueryDto = z.infer<typeof moderationFeedQuerySchema>;

export const adminJobFiltersQuerySchema = z.object({
  status: z.enum(['open', 'closed', 'draft', 'archived']).optional(),
  recruiterId: objectIdSchema.optional(),
  category: z.string().max(100).optional(),
  q: z.string().max(200).optional(),
  ...paginationQueryFields,
});
export type AdminJobFiltersQueryDto = z.infer<typeof adminJobFiltersQuerySchema>;

export const jobIdParamSchema = z.object({ id: objectIdSchema });

export const setJobStatusSchema = z.object({
  status: z.enum(['open', 'closed', 'draft', 'archived']),
});
export type SetJobStatusDto = z.infer<typeof setJobStatusSchema>;

// ---- Report Management ----

export const reportFiltersQuerySchema = z.object({
  status: z.enum(['open', 'resolved', 'dismissed']).optional(),
  targetType: z.enum(['user', 'post', 'portfolioProject', 'job', 'comment']).optional(),
  ...cursorPaginationQueryFields,
});
export type ReportFiltersQueryDto = z.infer<typeof reportFiltersQuerySchema>;

export const reportIdParamSchema = z.object({ id: objectIdSchema });

export const reviewReportSchema = z.object({
  note: z.string().trim().max(1000).optional(),
});
export type ReviewReportDto = z.infer<typeof reviewReportSchema>;

// ---- Audit Logs ----

export const auditLogQuerySchema = z.object({
  adminId: objectIdSchema.optional(),
  entityType: z
    .enum(['user', 'post', 'comment', 'portfolioProject', 'collaboration', 'job', 'report', 'platformConfiguration'])
    .optional(),
  entityId: objectIdSchema.optional(),
  ...cursorPaginationQueryFields,
});
export type AuditLogQueryDto = z.infer<typeof auditLogQuerySchema>;

// ---- Platform Settings ----

const homepageConfigSchema = z.object({
  heroHeadline: z.string().trim().max(200).optional(),
  heroSubheadline: z.string().trim().max(300).optional(),
  showTrending: z.boolean().optional(),
  showFeaturedDesigners: z.boolean().optional(),
});

const aiFeatureTogglesSchema = z.object({
  styleSense: z.boolean().optional(),
  trendPulse: z.boolean().optional(),
  talentMatch: z.boolean().optional(),
  styleMentor: z.boolean().optional(),
});

export const updateConfigurationSchema = z.object({
  maintenanceMode: z.boolean().optional(),
  maintenanceMessage: z.string().trim().max(500).nullable().optional(),
  featuredDesignerIds: z.array(objectIdSchema).max(50).optional(),
  featuredPortfolioProjectIds: z.array(objectIdSchema).max(50).optional(),
  trendingCategoryOverrides: z.array(z.string().trim().max(100)).max(50).optional(),
  homepageConfig: homepageConfigSchema.optional(),
  aiFeatureToggles: aiFeatureTogglesSchema.optional(),
});
export type UpdateConfigurationDto = z.infer<typeof updateConfigurationSchema>;
