import { SchemaType, type Schema } from '@google/generative-ai';
import { env } from '@config/env';
import type {
  ITrendInsightService,
  TrendInsightInput,
  TrendInsightResult,
} from '@interfaces/trend-insight-service.interface';
import { createGeminiJsonModel } from '@services/ai/gemini-client';
import { buildTrendInsightPrompt } from '@services/ai/trendpulse/prompt-builder';
import { parseTrendInsightResponse } from '@services/ai/trendpulse/response-parser';

const stringField: Schema = { type: SchemaType.STRING };
const stringArrayField: Schema = { type: SchemaType.ARRAY, items: stringField };

const trendInsightResponseSchema: Schema = {
  type: SchemaType.OBJECT,
  properties: {
    adjustedScore: { type: SchemaType.NUMBER },
    confidence: { type: SchemaType.NUMBER },
    summary: stringField,
    strengths: stringArrayField,
    weaknesses: stringArrayField,
    recommendations: stringArrayField,
    dimensionSummaries: {
      type: SchemaType.OBJECT,
      properties: {
        style: stringField,
        color: stringField,
        fabric: stringField,
        season: stringField,
      },
      required: ['style', 'color', 'fabric', 'season'],
    },
  },
  required: [
    'adjustedScore',
    'confidence',
    'summary',
    'strengths',
    'weaknesses',
    'recommendations',
    'dimensionSummaries',
  ],
};

/**
 * Gemini implementation of ITrendInsightService — text-only, schema-constrained
 * JSON, same provider and approach as StyleSense (vision) and TalentMatch
 * (explanation). Swapping providers means writing one new class against the
 * interface; TrendPulseService never changes.
 */
export class GeminiTrendInsightService implements ITrendInsightService {
  async generateInsight(input: TrendInsightInput): Promise<TrendInsightResult> {
    const model = createGeminiJsonModel(trendInsightResponseSchema);

    const result = await model.generateContent(buildTrendInsightPrompt(input), {
      timeout: env.AI_ANALYSIS_TIMEOUT_MS,
    });

    return parseTrendInsightResponse(result.response.text());
  }
}

export const geminiTrendInsightService = new GeminiTrendInsightService();
