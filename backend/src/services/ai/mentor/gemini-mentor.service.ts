import { env } from '@config/env';
import type { MentorTask } from '@models/mentor-recommendation.model';
import type { IMentorAiService } from '@interfaces/mentor-ai-service.interface';
import type { MentorContext, MentorProjectContext } from '@services/mentor/context-builder';
import { createGeminiJsonModel, createGeminiTextModel } from '@services/ai/gemini-client';
import {
  buildChatPrompt,
  buildTaskPrompt,
  type ChatTurn,
} from '@services/ai/mentor/prompt-builder';
import {
  MENTOR_GEMINI_SCHEMAS,
  parseMentorResponse,
  type MentorPayload,
} from '@services/ai/mentor/response-schemas';

/**
 * Gemini implementation of Style Mentor. Two paths, deliberately:
 * `generateTask` is schema-constrained JSON (the six structured features, which the
 * UI renders as cards), and `chat` is plain prose (the conversation, which a human
 * reads). Everything else — persona, scope fence, grounding — lives in the prompt
 * builder, so swapping providers means writing one class against IMentorAiService.
 */
export class GeminiMentorService implements IMentorAiService {
  async generateTask<T extends MentorTask>(
    task: T,
    context: MentorContext,
    targetProject?: MentorProjectContext,
  ): Promise<MentorPayload<T>> {
    const model = createGeminiJsonModel(MENTOR_GEMINI_SCHEMAS[task]);

    const result = await model.generateContent(buildTaskPrompt(task, context, targetProject), {
      timeout: env.AI_ANALYSIS_TIMEOUT_MS,
    });

    return parseMentorResponse(task, result.response.text());
  }

  async chat(context: MentorContext, history: ChatTurn[], message: string): Promise<string> {
    const model = createGeminiTextModel();

    const result = await model.generateContent(buildChatPrompt(context, history, message), {
      timeout: env.AI_ANALYSIS_TIMEOUT_MS,
    });

    const text = result.response.text().trim();
    if (!text) {
      throw new Error('Style Mentor returned an empty response');
    }
    return text;
  }
}

export const geminiMentorService = new GeminiMentorService();
