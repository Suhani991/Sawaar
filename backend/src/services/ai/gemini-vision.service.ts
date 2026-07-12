import { GoogleGenerativeAI, SchemaType, type Schema } from '@google/generative-ai';
import { env } from '@config/env';
import type { IVisionService, VisionAnalysisInput } from '@interfaces/vision-service.interface';
import { buildFashionAnalysisPrompt } from '@services/ai/prompt-builder';
import { parseVisionAnalysisResponse } from '@services/ai/response-parser';
import type { AnalysisResultFields } from '@interfaces/vision-service.interface';

const stringField: Schema = { type: SchemaType.STRING };
const stringArrayField: Schema = { type: SchemaType.ARRAY, items: stringField };

/**
 * Constrains Gemini's output to exactly this JSON shape — the model cannot
 * emit markdown, prose, or extra fields. This is the practical reason
 * Gemini was chosen over a plain chat-completion API: no fragile regex/
 * markdown-fence parsing of a free-form response is needed.
 */
const analysisResponseSchema: Schema = {
  type: SchemaType.OBJECT,
  properties: {
    garmentType: stringField,
    style: stringField,
    colorPalette: stringArrayField,
    primaryColor: stringField,
    secondaryColors: stringArrayField,
    fabric: stringField,
    pattern: stringField,
    fit: stringField,
    sleeveType: stringField,
    neckline: stringField,
    occasion: stringField,
    season: stringField,
    genderCategory: stringField,
    fashionCategory: stringField,
    keywords: stringArrayField,
    confidenceScore: { type: SchemaType.NUMBER },
    summary: stringField,
  },
  required: [
    'garmentType',
    'style',
    'colorPalette',
    'primaryColor',
    'fabric',
    'keywords',
    'confidenceScore',
    'summary',
  ],
};

async function toInlineImage(input: VisionAnalysisInput): Promise<{ data: string; mimeType: string }> {
  if (input.buffer) {
    return { data: input.buffer.toString('base64'), mimeType: input.mimeType };
  }
  if (input.url) {
    const response = await fetch(input.url);
    if (!response.ok) {
      throw new Error(`Failed to fetch image for AI analysis (HTTP ${response.status})`);
    }
    const arrayBuffer = await response.arrayBuffer();
    return { data: Buffer.from(arrayBuffer).toString('base64'), mimeType: input.mimeType };
  }
  throw new Error('VisionAnalysisInput requires either a buffer or a url');
}

/**
 * Gemini 2.0 Flash implementation of IVisionService — see the Sprint 5
 * write-up for why Gemini was chosen (free tier, native JSON-schema output,
 * ~1-2s latency). Swapping providers means writing one new class against
 * IVisionService; nothing else in the app (AIAnalysisService, the upload
 * flow, the retry endpoint) needs to change.
 */
export class GeminiVisionService implements IVisionService {
  async analyzeFashionImage(input: VisionAnalysisInput): Promise<AnalysisResultFields> {
    if (!env.GEMINI_API_KEY) {
      throw new Error('GEMINI_API_KEY is not configured');
    }

    const client = new GoogleGenerativeAI(env.GEMINI_API_KEY);
    const model = client.getGenerativeModel({
      model: env.GEMINI_MODEL,
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: analysisResponseSchema,
      },
    });

    const { data, mimeType } = await toInlineImage(input);

    const result = await model.generateContent(
      {
        contents: [
          {
            role: 'user',
            parts: [{ text: buildFashionAnalysisPrompt() }, { inlineData: { data, mimeType } }],
          },
        ],
      },
      { timeout: env.AI_ANALYSIS_TIMEOUT_MS },
    );

    return parseVisionAnalysisResponse(result.response.text());
  }
}

export const geminiVisionService = new GeminiVisionService();
