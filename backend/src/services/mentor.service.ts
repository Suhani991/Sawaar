import { Types } from 'mongoose';
import type { MentorTask } from '@models/mentor-recommendation.model';
import type { MentorRecommendationDocument } from '@models/mentor-recommendation.model';
import type { MentorConversationDocument } from '@models/mentor-conversation.model';
import type {
  IMentorConversationRepository,
  IMentorHistoryRepository,
  IMentorRecommendationRepository,
} from '@interfaces/mentor-repository.interface';
import type { IMentorAiService } from '@interfaces/mentor-ai-service.interface';
import type { IPortfolioProjectRepository } from '@interfaces/portfolio-project-repository.interface';
import {
  mentorConversationRepository,
  mentorHistoryRepository,
  mentorRecommendationRepository,
} from '@repositories/mentor.repository';
import { portfolioProjectRepository } from '@repositories/portfolio-project.repository';
import { geminiMentorService } from '@services/ai/mentor/gemini-mentor.service';
import {
  hashContext,
  mentorContextBuilder,
  type MentorContextBuilder,
  type MentorProjectContext,
} from '@services/mentor/context-builder';
import type { ChatTurn } from '@services/ai/mentor/prompt-builder';
import { assertOwnership } from '@services/validation.service';
import { ApiError } from '@utils/ApiError';
import { logger } from '@utils/logger';
import { normalizePagination } from '@utils/pagination';
import type { PaginatedResult, PaginationQuery } from '@sawaar/shared';
import { emitAppEvent } from '@events/app-events';

/**
 * How many recent turns are replayed into the chat prompt. Bounded on purpose: a
 * 200-message thread must not grow the prompt (and the bill) without limit — the
 * mentor's real grounding is the context snapshot, not the transcript.
 */
const CHAT_HISTORY_WINDOW = 10;
const MAX_TRANSCRIPT = 200;
const MAX_RECOMMENDATIONS = 30;

export interface MentorRecommendationDto {
  id: string;
  task: MentorTask;
  projectId: string | null;
  payload: Record<string, unknown>;
  /** True when this was served from cache — no AI call, no tokens spent. */
  cached: boolean;
  createdAt: Date;
}

export interface ConversationDto {
  id: string;
  title: string;
  messageCount: number;
  lastMessageAt: Date;
  createdAt: Date;
}

export interface TurnDto {
  id: string;
  prompt: string;
  response: string;
  createdAt: Date;
}

export interface ChatResultDto {
  conversation: ConversationDto;
  turn: TurnDto;
}

function toRecommendationDto(
  doc: MentorRecommendationDocument,
  cached: boolean,
): MentorRecommendationDto {
  return {
    id: doc.id as string,
    task: doc.task,
    projectId: doc.projectId?.toString() ?? null,
    payload: doc.payload,
    cached,
    createdAt: doc.createdAt,
  };
}

function toConversationDto(doc: MentorConversationDocument): ConversationDto {
  return {
    id: doc.id as string,
    title: doc.title,
    messageCount: doc.messageCount,
    lastMessageAt: doc.lastMessageAt,
    createdAt: doc.createdAt,
  };
}

/** A thread's opening question becomes its title, so the sidebar is scannable. */
function deriveTitle(message: string): string {
  const trimmed = message.trim().replace(/\s+/g, ' ');
  return trimmed.length > 60 ? `${trimmed.slice(0, 57)}…` : trimmed;
}

/**
 * Unlike StyleSense and TrendPulse, Style Mentor has NO deterministic fallback —
 * and deliberately so. Those epics fall back to a computed score because a real
 * engine underpins them; mentorship advice is generative by nature, and emitting
 * templated "advice" that pretends to be personalised would be worse than saying
 * nothing. So a provider outage surfaces honestly as 503 (upstream unavailable,
 * retryable) rather than a 500 (our bug) or, worse, fabricated guidance.
 */
async function callProvider<T>(fn: () => Promise<T>, ownerId: string): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown AI provider failure';
    logger.error('Style Mentor provider call failed', { ownerId, message });
    throw ApiError.serviceUnavailable(
      'Style Mentor is unavailable right now. Please try again in a moment.',
    );
  }
}

/**
 * Style Mentor orchestrator.
 *
 * The caching layer is the interesting part: every structured task is keyed by
 * {owner, task, projectId, contextHash}. The hash fingerprints the designer's
 * profile/portfolio/trend snapshot, so asking for the same advice while nothing has
 * changed is a **zero-token cache hit**, while editing a project or re-running
 * TrendPulse moves the hash and forces genuinely fresh advice. That is what keeps
 * a six-feature AI assistant affordable.
 */
export class MentorService {
  constructor(
    private readonly recommendationRepo: IMentorRecommendationRepository = mentorRecommendationRepository,
    private readonly conversationRepo: IMentorConversationRepository = mentorConversationRepository,
    private readonly historyRepo: IMentorHistoryRepository = mentorHistoryRepository,
    private readonly projectRepo: IPortfolioProjectRepository = portfolioProjectRepository,
    private readonly ai: IMentorAiService = geminiMentorService,
    private readonly contextBuilder: MentorContextBuilder = mentorContextBuilder,
  ) {}

  /**
   * Runs one of the six structured features. `force` bypasses the cache (the
   * "Regenerate" button) — otherwise an unchanged context is served for free.
   */
  async runTask(
    ownerId: string,
    task: MentorTask,
    options: { projectId?: string; force?: boolean } = {},
  ): Promise<MentorRecommendationDto> {
    const context = await this.contextBuilder.build(ownerId);
    const contextHash = hashContext(context);

    let targetProject: MentorProjectContext | undefined;
    if (task === 'project_description') {
      if (!options.projectId) {
        throw ApiError.badRequest('projectId is required to generate a project description');
      }
      targetProject = await this.resolveOwnedProject(ownerId, options.projectId, context.projects);
    }

    const projectId = targetProject ? new Types.ObjectId(targetProject.id) : null;

    if (!options.force) {
      const cached = await this.recommendationRepo.findCached({
        ownerId,
        task,
        projectId: targetProject?.id ?? null,
        contextHash,
      });
      if (cached) {
        return toRecommendationDto(cached, true);
      }
    }

    const payload = await callProvider(
      () => this.ai.generateTask(task, context, targetProject),
      ownerId,
    );

    const saved = await this.recommendationRepo.upsert({
      ownerId: new Types.ObjectId(ownerId),
      task,
      contextHash,
      projectId,
      payload: payload as unknown as Record<string, unknown>,
      provider: 'gemini',
    });

    // Only a genuine cache miss is "new information" worth notifying about.
    if (task === 'portfolio_review') {
      emitAppEvent('mentor.review_ready', { userId: ownerId, task });
    } else if (task === 'career_roadmap') {
      emitAppEvent('mentor.career_recommendations', { userId: ownerId });
    }

    return toRecommendationDto(saved, false);
  }

  async listRecommendations(ownerId: string): Promise<MentorRecommendationDto[]> {
    const items = await this.recommendationRepo.listByOwner(ownerId, MAX_RECOMMENDATIONS);
    return items.map((item) => toRecommendationDto(item, true));
  }

  /** Grounded chat. Starts a thread when no conversationId is given. */
  async chat(
    ownerId: string,
    message: string,
    conversationId?: string,
  ): Promise<ChatResultDto> {
    const context = await this.contextBuilder.build(ownerId);

    const conversation = conversationId
      ? await this.requireOwnedConversation(ownerId, conversationId)
      : await this.conversationRepo.create({
          ownerId: new Types.ObjectId(ownerId),
          title: deriveTitle(message),
        });

    // Only the last N turns are replayed — the prompt must not grow with the thread.
    const recent = await this.historyRepo.listRecentByConversation(
      conversation.id as string,
      CHAT_HISTORY_WINDOW,
    );
    const history: ChatTurn[] = recent
      .reverse()
      .map((turn) => ({ prompt: turn.prompt, response: turn.response }));

    const response = await callProvider(() => this.ai.chat(context, history, message), ownerId);
    const now = new Date();

    const turn = await this.historyRepo.append({
      conversationId: conversation._id,
      ownerId: new Types.ObjectId(ownerId),
      prompt: message,
      response,
      provider: 'gemini',
    });
    await this.conversationRepo.recordTurn(conversation.id as string, now);

    return {
      conversation: {
        ...toConversationDto(conversation),
        messageCount: conversation.messageCount + 1,
        lastMessageAt: now,
      },
      turn: {
        id: turn.id as string,
        prompt: turn.prompt,
        response: turn.response,
        createdAt: turn.createdAt,
      },
    };
  }

  async listConversations(
    ownerId: string,
    pagination: PaginationQuery,
  ): Promise<PaginatedResult<ConversationDto>> {
    const normalized = normalizePagination(pagination);
    const { items, totalItems } = await this.conversationRepo.listByOwner(ownerId, normalized);

    return {
      items: items.map(toConversationDto),
      page: normalized.page,
      limit: normalized.limit,
      totalItems,
      totalPages: Math.ceil(totalItems / normalized.limit),
    };
  }

  async getTranscript(ownerId: string, conversationId: string): Promise<TurnDto[]> {
    await this.requireOwnedConversation(ownerId, conversationId);
    const turns = await this.historyRepo.listByConversation(conversationId, MAX_TRANSCRIPT);
    return turns.map((turn) => ({
      id: turn.id as string,
      prompt: turn.prompt,
      response: turn.response,
      createdAt: turn.createdAt,
    }));
  }

  async deleteConversation(ownerId: string, conversationId: string): Promise<void> {
    await this.requireOwnedConversation(ownerId, conversationId);
    await this.historyRepo.deleteByConversation(conversationId);
    await this.conversationRepo.deleteById(conversationId);
  }

  /** Conversation history is private: a non-owner gets 403, never someone else's transcript. */
  private async requireOwnedConversation(
    ownerId: string,
    conversationId: string,
  ): Promise<MentorConversationDocument> {
    const conversation = await this.conversationRepo.findById(conversationId);
    if (!conversation) {
      throw ApiError.notFound('Conversation not found');
    }
    assertOwnership(conversation.ownerId, ownerId);
    return conversation;
  }

  /**
   * A project description may only be generated for a project the requester owns —
   * checked against the DB, not just the context snapshot, so a forged id can't
   * pull another designer's project into the prompt.
   */
  private async resolveOwnedProject(
    ownerId: string,
    projectId: string,
    contextProjects: MentorProjectContext[],
  ): Promise<MentorProjectContext> {
    const project = await this.projectRepo.findById(projectId);
    if (!project) {
      throw ApiError.notFound('Portfolio project not found');
    }
    assertOwnership(project.ownerId, ownerId);

    // Prefer the already-built snapshot; fall back for a project outside the
    // context's recency cap (the designer can still ask about an older one).
    const fromContext = contextProjects.find((candidate) => candidate.id === projectId);
    if (fromContext) {
      return fromContext;
    }

    return {
      id: project.id as string,
      title: project.title,
      category: project.category,
      hasDescription: Boolean(project.description?.trim()),
      mediaCount: project.mediaCount,
      tags: project.aggregateAiTags.keywords.slice(0, 5),
      trendScore: project.latestTrendScore?.score ?? null,
    };
  }
}

export const mentorService = new MentorService();
