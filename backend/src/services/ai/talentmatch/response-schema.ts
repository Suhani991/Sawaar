import { z } from 'zod';

/**
 * Validates the AI adjustment layer's JSON output before it's trusted —
 * same trust-boundary rationale as StyleSense's response-schema.ts. Field
 * shape matches interfaces/explanation-service.interface.ts's ExplanationResult.
 */
export const talentMatchExplanationSchema = z.object({
  adjustedScore: z.number().min(0).max(100),
  confidence: z.number().min(0).max(100),
  summary: z.string().trim().min(1).max(500),
  reasons: z.array(z.string().trim().min(1).max(300)).min(1).max(8),
});

export type TalentMatchExplanationResult = z.infer<typeof talentMatchExplanationSchema>;
