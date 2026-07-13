import type { MentorTask } from '@models/mentor-recommendation.model';
import type { MentorContext, MentorProjectContext } from '@services/mentor/context-builder';
import type { MentorPayload } from '@services/ai/mentor/response-schemas';
import type { ChatTurn } from '@services/ai/mentor/prompt-builder';

/**
 * Abstraction over whichever model backs Style Mentor — mirrors IVisionService,
 * IExplanationService and ITrendInsightService. One interface covers both paths:
 * the six schema-constrained structured tasks, and the grounded free-form chat.
 *
 * MentorService depends only on this, so it is unit-testable with no AI
 * credentials and the provider can be swapped by writing one new class.
 */
export interface IMentorAiService {
  generateTask<T extends MentorTask>(
    task: T,
    context: MentorContext,
    targetProject?: MentorProjectContext,
  ): Promise<MentorPayload<T>>;

  chat(context: MentorContext, history: ChatTurn[], message: string): Promise<string>;
}
