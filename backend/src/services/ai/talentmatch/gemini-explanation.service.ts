import { SchemaType, type Schema } from '@google/generative-ai';
import { env } from '@config/env';
import type {
  ExplanationInput,
  ExplanationResult,
  IExplanationService,
} from '@interfaces/explanation-service.interface';
import { createGeminiJsonModel } from '@services/ai/gemini-client';
import { buildTalentMatchPrompt } from '@services/ai/talentmatch/prompt-builder';
import { parseTalentMatchResponse } from '@services/ai/talentmatch/response-parser';

const explanationResponseSchema: Schema = {
  type: SchemaType.OBJECT,
  properties: {
    adjustedScore: { type: SchemaType.NUMBER },
    confidence: { type: SchemaType.NUMBER },
    summary: { type: SchemaType.STRING },
    reasons: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } },
  },
  required: ['adjustedScore', 'confidence', 'summary', 'reasons'],
};

/**
 * Text-only counterpart to GeminiVisionService (Sprint 5) — same provider,
 * same schema-constrained-JSON approach, no image input. Kept as a separate
 * class (not a shared base) since the two have nothing in common besides
 * "call Gemini and parse JSON"; forcing a shared abstraction over that would
 * be a premature abstraction for two call sites.
 */
export class GeminiExplanationService implements IExplanationService {
  async explainMatch(input: ExplanationInput): Promise<ExplanationResult> {
    const model = createGeminiJsonModel(explanationResponseSchema);

    const result = await model.generateContent(buildTalentMatchPrompt(input), {
      timeout: env.AI_ANALYSIS_TIMEOUT_MS,
    });

    return parseTalentMatchResponse(result.response.text());
  }
}

export const geminiExplanationService = new GeminiExplanationService();
