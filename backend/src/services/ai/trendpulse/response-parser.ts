import { trendInsightSchema, type TrendInsightParsed } from '@services/ai/trendpulse/response-schema';

export function parseTrendInsightResponse(rawText: string): TrendInsightParsed {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('TrendPulse AI response was not valid JSON');
  }

  // Models sometimes express a 0-100 confidence as a 0-1 fraction despite the
  // prompt asking for a percentage — same normalization StyleSense applies.
  if (parsed !== null && typeof parsed === 'object' && 'confidence' in parsed) {
    const candidate = (parsed as { confidence: unknown }).confidence;
    if (typeof candidate === 'number' && candidate > 0 && candidate <= 1) {
      (parsed as { confidence: number }).confidence = candidate * 100;
    }
  }

  const result = trendInsightSchema.safeParse(parsed);
  if (!result.success) {
    throw new Error(`TrendPulse AI response failed schema validation: ${result.error.message}`);
  }
  return result.data;
}
