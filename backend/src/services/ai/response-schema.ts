import { z } from 'zod';

/**
 * Validates the AI provider's JSON output before it's trusted anywhere in
 * the app — schema-constrained generation (see gemini-vision.service.ts)
 * makes malformed output unlikely, but an external service's response is
 * still a trust boundary. Field-for-field, this matches
 * interfaces/vision-service.interface.ts's AnalysisResultFields.
 */
export const visionAnalysisSchema = z.object({
  garmentType: z.string().trim().min(1).max(100),
  style: z.string().trim().min(1).max(100),
  colorPalette: z.array(z.string().trim().min(1).max(50)).max(10).default([]),
  primaryColor: z.string().trim().min(1).max(50),
  secondaryColors: z.array(z.string().trim().min(1).max(50)).max(10).default([]),
  fabric: z.string().trim().min(1).max(100),
  pattern: z.string().trim().min(1).max(100).nullable().default(null),
  fit: z.string().trim().min(1).max(100).nullable().default(null),
  sleeveType: z.string().trim().min(1).max(100).nullable().default(null),
  neckline: z.string().trim().min(1).max(100).nullable().default(null),
  occasion: z.string().trim().min(1).max(100).nullable().default(null),
  season: z.string().trim().min(1).max(50).nullable().default(null),
  genderCategory: z.string().trim().min(1).max(50).nullable().default(null),
  fashionCategory: z.string().trim().min(1).max(100).nullable().default(null),
  keywords: z.array(z.string().trim().min(1).max(50)).max(15).default([]),
  confidenceScore: z.number().min(0).max(100),
  summary: z.string().trim().min(1).max(500),
});

export type VisionAnalysisResult = z.infer<typeof visionAnalysisSchema>;
