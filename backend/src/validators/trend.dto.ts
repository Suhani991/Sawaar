import { z } from 'zod';

/** Analyze/refresh take no body — the portfolio is resolved from the authenticated user. */
export const analyzeTrendSchema = z.object({}).strict();

export const trendHistoryQuerySchema = z.object({
  limit: z.coerce.number().int().positive().max(100).optional(),
});
export type TrendHistoryQueryDto = z.infer<typeof trendHistoryQuerySchema>;
