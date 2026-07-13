import { z } from 'zod';

/**
 * Validates TrendPulse's AI insight output before it's trusted — same
 * trust-boundary rationale as StyleSense/TalentMatch. Field shape matches
 * TrendInsightResult in interfaces/trend-insight-service.interface.ts.
 */
export const trendInsightSchema = z.object({
  adjustedScore: z.number().min(0).max(100),
  confidence: z.number().min(0).max(100),
  summary: z.string().trim().min(1).max(800),
  strengths: z.array(z.string().trim().min(1).max(200)).max(8).default([]),
  weaknesses: z.array(z.string().trim().min(1).max(200)).max(8).default([]),
  recommendations: z.array(z.string().trim().min(1).max(300)).min(1).max(8),
  dimensionSummaries: z.object({
    style: z.string().trim().min(1).max(400),
    color: z.string().trim().min(1).max(400),
    fabric: z.string().trim().min(1).max(400),
    season: z.string().trim().min(1).max(400),
  }),
});

export type TrendInsightParsed = z.infer<typeof trendInsightSchema>;
