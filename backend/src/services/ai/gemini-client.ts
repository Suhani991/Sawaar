import { GoogleGenerativeAI, type GenerativeModel, type Schema } from '@google/generative-ai';
import { env } from '@config/env';

/**
 * Builds a Gemini model constrained to emit JSON matching `responseSchema`.
 *
 * All three AI epics (StyleSense vision, TalentMatch explanation, TrendPulse
 * insight) need the identical four steps — assert the key, construct the
 * client, select the model, pin schema-constrained JSON output — so they share
 * this factory rather than each repeating it. The per-epic services keep their
 * own prompts, schemas, and parsers; only this boilerplate is shared.
 */
export function createGeminiJsonModel(responseSchema: Schema): GenerativeModel {
  if (!env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not configured');
  }

  const client = new GoogleGenerativeAI(env.GEMINI_API_KEY);
  return client.getGenerativeModel({
    model: env.GEMINI_MODEL,
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema,
    },
  });
}
