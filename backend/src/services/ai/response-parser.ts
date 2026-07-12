import { visionAnalysisSchema, type VisionAnalysisResult } from '@services/ai/response-schema';

/**
 * Turns the raw text Gemini returns into a validated result. Two defensive
 * steps beyond a plain JSON.parse: (1) models are inconsistent about whether
 * "confidence" means a 0-1 fraction or a 0-100 percentage despite the prompt
 * asking for a percentage, so a fractional value is normalized up-front; (2)
 * the parsed object still goes through Zod — schema-constrained generation
 * makes malformed output unlikely, not impossible.
 */
export function parseVisionAnalysisResponse(rawText: string): VisionAnalysisResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('AI vision response was not valid JSON');
  }

  if (parsed !== null && typeof parsed === 'object' && 'confidenceScore' in parsed) {
    const candidate = (parsed as { confidenceScore: unknown }).confidenceScore;
    if (typeof candidate === 'number' && candidate > 0 && candidate <= 1) {
      (parsed as { confidenceScore: number }).confidenceScore = candidate * 100;
    }
  }

  const result = visionAnalysisSchema.safeParse(parsed);
  if (!result.success) {
    throw new Error(`AI vision response failed schema validation: ${result.error.message}`);
  }
  return result.data;
}
