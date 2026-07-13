import { GoogleGenerativeAI, type GenerativeModel, type Schema } from '@google/generative-ai';
import { env } from '@config/env';

function createClient(): GoogleGenerativeAI {
  if (!env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not configured');
  }
  return new GoogleGenerativeAI(env.GEMINI_API_KEY);
}

/**
 * Builds a Gemini model constrained to emit JSON matching `responseSchema`.
 *
 * Every AI epic (StyleSense vision, TalentMatch explanation, TrendPulse insight,
 * Style Mentor's structured tasks) needs the identical four steps — assert the
 * key, construct the client, select the model, pin schema-constrained JSON output
 * — so they share this factory rather than each repeating it. The per-epic
 * services keep their own prompts, schemas, and parsers; only this boilerplate is
 * shared.
 */
export function createGeminiJsonModel(responseSchema: Schema): GenerativeModel {
  return createClient().getGenerativeModel({
    model: env.GEMINI_MODEL,
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema,
    },
  });
}

/**
 * Builds a Gemini model that returns plain prose. Style Mentor's free-form chat is
 * the one AI path in the platform whose output is meant to be *read*, not parsed —
 * forcing it through a JSON schema would only make it stilted.
 */
export function createGeminiTextModel(): GenerativeModel {
  return createClient().getGenerativeModel({ model: env.GEMINI_MODEL });
}
