import { describe, it, expect, vi } from 'vitest';
import { Types } from 'mongoose';
import { MentorService } from '@services/mentor.service';
import type { MentorContextBuilder, MentorContext } from '@services/mentor/context-builder';
import type { IMentorAiService } from '@interfaces/mentor-ai-service.interface';
import type {
  IMentorConversationRepository,
  IMentorHistoryRepository,
  IMentorRecommendationRepository,
} from '@interfaces/mentor-repository.interface';
import type { IPortfolioProjectRepository } from '@interfaces/portfolio-project-repository.interface';
import type { MentorRecommendationDocument } from '@models/mentor-recommendation.model';
import type { MentorConversationDocument } from '@models/mentor-conversation.model';
import type { MentorHistoryDocument } from '@models/mentor-history.model';
import type { PortfolioProjectDocument } from '@models/portfolio-project.model';

const ownerId = new Types.ObjectId();
const projectId = new Types.ObjectId();
const conversationId = new Types.ObjectId();

function fakeContext(overrides: Partial<MentorContext> = {}): MentorContext {
  return {
    displayName: 'Ada',
    headline: null,
    bio: null,
    skills: ['Draping'],
    softwareSkills: [],
    experienceYears: 3,
    experience: [],
    education: [],
    careerGoals: null,
    jobInterests: [],
    projectCount: 1,
    analyzedImageCount: 4,
    projects: [
      {
        id: projectId.toString(),
        title: 'Monsoon',
        category: 'Luxury Fashion',
        hasDescription: false,
        mediaCount: 4,
        tags: ['minimalist'],
        trendScore: 83,
      },
    ],
    styleTags: ['minimalist'],
    fabricTags: ['linen'],
    colorTags: ['ivory'],
    trend: null,
    recruiterFeedback: [],
    ...overrides,
  };
}

function createMockContextBuilder(context: MentorContext = fakeContext()): MentorContextBuilder {
  return { build: vi.fn().mockResolvedValue(context) } as unknown as MentorContextBuilder;
}

function createMockRecommendationRepo(
  overrides: Partial<IMentorRecommendationRepository> = {},
): IMentorRecommendationRepository {
  return {
    findCached: vi.fn().mockResolvedValue(null),
    upsert: vi.fn().mockImplementation((input) => ({
      id: 'rec-1',
      ...input,
      createdAt: new Date(),
    })),
    listByOwner: vi.fn().mockResolvedValue([]),
    ...overrides,
  };
}

function createMockConversationRepo(
  overrides: Partial<IMentorConversationRepository> = {},
): IMentorConversationRepository {
  return {
    create: vi.fn().mockResolvedValue({
      id: conversationId.toString(),
      _id: conversationId,
      ownerId,
      title: 'How do I improve?',
      messageCount: 0,
      lastMessageAt: new Date(),
      createdAt: new Date(),
    } as unknown as MentorConversationDocument),
    findById: vi.fn(),
    listByOwner: vi.fn().mockResolvedValue({ items: [], totalItems: 0 }),
    recordTurn: vi.fn(),
    deleteById: vi.fn(),
    ...overrides,
  };
}

function createMockHistoryRepo(
  overrides: Partial<IMentorHistoryRepository> = {},
): IMentorHistoryRepository {
  return {
    append: vi.fn().mockImplementation((input) => ({
      id: 'turn-1',
      ...input,
      createdAt: new Date(),
    })),
    listByConversation: vi.fn().mockResolvedValue([]),
    listRecentByConversation: vi.fn().mockResolvedValue([]),
    countAll: vi.fn().mockResolvedValue(0),
    deleteByConversation: vi.fn(),
    ...overrides,
  };
}

function createMockProjectRepo(
  overrides: Partial<IPortfolioProjectRepository> = {},
): IPortfolioProjectRepository {
  return {
    create: vi.fn(),
    findById: vi.fn().mockResolvedValue({
      id: projectId.toString(),
      ownerId,
      title: 'Monsoon',
      category: 'Luxury Fashion',
      description: null,
      mediaCount: 4,
      aggregateAiTags: { garmentTypes: [], styles: [], colorPalette: [], fabrics: [], keywords: [] },
      latestTrendScore: null,
    } as unknown as PortfolioProjectDocument),
    updateById: vi.fn(),
    deleteById: vi.fn(),
    incrementMediaCount: vi.fn(),
    incrementEngagementCount: vi.fn(),
    setThumbnail: vi.fn(),
    updateAggregateAiTags: vi.fn(),
    updateLatestTrendScore: vi.fn(),
    listByOwner: vi.fn(),
    listPublic: vi.fn(),
    findAllByOwner: vi.fn().mockResolvedValue([]),
    searchAdvanced: vi.fn().mockResolvedValue([]),
    listTrending: vi.fn().mockResolvedValue([]),
    getCategoryDistribution: vi.fn().mockResolvedValue([]),
    getTopOwners: vi.fn().mockResolvedValue([]),
    sumEngagementByOwner: vi.fn().mockResolvedValue({ views: 0, likes: 0, comments: 0, bookmarks: 0 }),
    setModerationStatus: vi.fn().mockResolvedValue(undefined),
    countAll: vi.fn().mockResolvedValue(0),
    incrementViewsCount: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

function createMockAi(overrides: Partial<IMentorAiService> = {}): IMentorAiService {
  return {
    generateTask: vi.fn().mockResolvedValue({ summary: 'fresh advice' }),
    chat: vi.fn().mockResolvedValue('Here is my grounded reply.'),
    ...overrides,
  };
}

function buildService(o: {
  recommendationRepo?: IMentorRecommendationRepository;
  conversationRepo?: IMentorConversationRepository;
  historyRepo?: IMentorHistoryRepository;
  projectRepo?: IPortfolioProjectRepository;
  ai?: IMentorAiService;
  context?: MentorContext;
} = {}) {
  return new MentorService(
    o.recommendationRepo ?? createMockRecommendationRepo(),
    o.conversationRepo ?? createMockConversationRepo(),
    o.historyRepo ?? createMockHistoryRepo(),
    o.projectRepo ?? createMockProjectRepo(),
    o.ai ?? createMockAi(),
    createMockContextBuilder(o.context ?? fakeContext()),
  );
}

describe('MentorService.runTask — the caching layer', () => {
  it('calls the AI and persists the result on a cache miss', async () => {
    const recommendationRepo = createMockRecommendationRepo();
    const ai = createMockAi();
    const service = buildService({ recommendationRepo, ai });

    const result = await service.runTask(ownerId.toString(), 'portfolio_review');

    expect(ai.generateTask).toHaveBeenCalledOnce();
    expect(recommendationRepo.upsert).toHaveBeenCalledOnce();
    expect(result.cached).toBe(false);
  });

  it('serves a cache hit with ZERO AI calls — the whole point of contextHash', async () => {
    const cachedDoc = {
      id: 'rec-cached',
      task: 'portfolio_review',
      projectId: null,
      payload: { summary: 'cached advice' },
      createdAt: new Date(),
    } as unknown as MentorRecommendationDocument;

    const recommendationRepo = createMockRecommendationRepo({
      findCached: vi.fn().mockResolvedValue(cachedDoc),
    });
    const ai = createMockAi();
    const service = buildService({ recommendationRepo, ai });

    const result = await service.runTask(ownerId.toString(), 'portfolio_review');

    expect(ai.generateTask).not.toHaveBeenCalled();
    expect(recommendationRepo.upsert).not.toHaveBeenCalled();
    expect(result.cached).toBe(true);
    expect(result.payload).toEqual({ summary: 'cached advice' });
  });

  it('bypasses the cache when force is set (the Regenerate button)', async () => {
    const recommendationRepo = createMockRecommendationRepo({
      findCached: vi.fn().mockResolvedValue({ id: 'x' } as unknown as MentorRecommendationDocument),
    });
    const ai = createMockAi();
    const service = buildService({ recommendationRepo, ai });

    const result = await service.runTask(ownerId.toString(), 'portfolio_review', { force: true });

    expect(recommendationRepo.findCached).not.toHaveBeenCalled();
    expect(ai.generateTask).toHaveBeenCalledOnce();
    expect(result.cached).toBe(false);
  });

  it('derives a different cache key when the context changes, so advice is never stale', async () => {
    const recommendationRepo = createMockRecommendationRepo();
    const first = buildService({ recommendationRepo, context: fakeContext({ skills: ['Draping'] }) });
    const second = buildService({
      recommendationRepo,
      context: fakeContext({ skills: ['Draping', 'Tailoring'] }),
    });

    await first.runTask(ownerId.toString(), 'career_roadmap');
    await second.runTask(ownerId.toString(), 'career_roadmap');

    const hashes = vi.mocked(recommendationRepo.upsert).mock.calls.map((c) => c[0].contextHash);
    expect(hashes[0]).not.toBe(hashes[1]);
  });
});

describe('MentorService — AI provider failure', () => {
  it('surfaces a provider outage as 503 and never fabricates advice', async () => {
    const recommendationRepo = createMockRecommendationRepo();
    const ai = createMockAi({
      generateTask: vi.fn().mockRejectedValue(new Error('GEMINI_API_KEY is not configured')),
    });
    const service = buildService({ recommendationRepo, ai });

    await expect(service.runTask(ownerId.toString(), 'portfolio_review')).rejects.toMatchObject({
      statusCode: 503,
    });
    // Crucially: nothing templated was persisted and passed off as mentorship.
    expect(recommendationRepo.upsert).not.toHaveBeenCalled();
  });

  it('surfaces a chat provider outage as 503 without persisting an empty turn', async () => {
    const historyRepo = createMockHistoryRepo();
    const ai = createMockAi({ chat: vi.fn().mockRejectedValue(new Error('quota exhausted')) });
    const service = buildService({ historyRepo, ai });

    await expect(service.chat(ownerId.toString(), 'help')).rejects.toMatchObject({
      statusCode: 503,
    });
    expect(historyRepo.append).not.toHaveBeenCalled();
  });
});

describe('MentorService.runTask — project_description', () => {
  it('requires a projectId', async () => {
    const service = buildService();
    await expect(
      service.runTask(ownerId.toString(), 'project_description'),
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  it("rejects generating a description for a project the requester doesn't own (403)", async () => {
    const projectRepo = createMockProjectRepo({
      findById: vi.fn().mockResolvedValue({
        id: projectId.toString(),
        ownerId: new Types.ObjectId(), // someone else
        title: 'Not yours',
      } as unknown as PortfolioProjectDocument),
    });
    const ai = createMockAi();
    const service = buildService({ projectRepo, ai });

    await expect(
      service.runTask(ownerId.toString(), 'project_description', { projectId: projectId.toString() }),
    ).rejects.toMatchObject({ statusCode: 403 });
    expect(ai.generateTask).not.toHaveBeenCalled();
  });

  it('404s when the project does not exist', async () => {
    const projectRepo = createMockProjectRepo({ findById: vi.fn().mockResolvedValue(null) });
    const service = buildService({ projectRepo });

    await expect(
      service.runTask(ownerId.toString(), 'project_description', { projectId: projectId.toString() }),
    ).rejects.toMatchObject({ statusCode: 404 });
  });

  it('passes the owned project through to the AI as the target', async () => {
    const ai = createMockAi();
    const service = buildService({ ai });

    await service.runTask(ownerId.toString(), 'project_description', {
      projectId: projectId.toString(),
    });

    expect(ai.generateTask).toHaveBeenCalledWith(
      'project_description',
      expect.anything(),
      expect.objectContaining({ id: projectId.toString(), title: 'Monsoon' }),
    );
  });
});

describe('MentorService.chat', () => {
  it('starts a new conversation, titled from the opening message', async () => {
    const conversationRepo = createMockConversationRepo();
    const service = buildService({ conversationRepo });

    const result = await service.chat(ownerId.toString(), 'How do I improve my portfolio?');

    expect(conversationRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'How do I improve my portfolio?' }),
    );
    expect(result.turn.response).toBe('Here is my grounded reply.');
  });

  it('persists the turn and bumps the conversation', async () => {
    const historyRepo = createMockHistoryRepo();
    const conversationRepo = createMockConversationRepo();
    const service = buildService({ historyRepo, conversationRepo });

    await service.chat(ownerId.toString(), 'Any tips?');

    expect(historyRepo.append).toHaveBeenCalledWith(
      expect.objectContaining({ prompt: 'Any tips?', response: 'Here is my grounded reply.' }),
    );
    expect(conversationRepo.recordTurn).toHaveBeenCalledOnce();
  });

  it('replays only the bounded recent window into the prompt, oldest-first', async () => {
    const historyRepo = createMockHistoryRepo({
      // Repo returns newest-first (index-aligned); the service must reverse it.
      listRecentByConversation: vi.fn().mockResolvedValue([
        { prompt: 'second', response: 'B' },
        { prompt: 'first', response: 'A' },
      ] as unknown as MentorHistoryDocument[]),
    });
    const conversationRepo = createMockConversationRepo({
      findById: vi.fn().mockResolvedValue({
        id: conversationId.toString(),
        _id: conversationId,
        ownerId,
        messageCount: 2,
        title: 't',
        lastMessageAt: new Date(),
        createdAt: new Date(),
      } as unknown as MentorConversationDocument),
    });
    const ai = createMockAi();
    const service = buildService({ historyRepo, conversationRepo, ai });

    await service.chat(ownerId.toString(), 'third', conversationId.toString());

    expect(historyRepo.listRecentByConversation).toHaveBeenCalledWith(
      conversationId.toString(),
      10,
    );
    const historyArg = vi.mocked(ai.chat).mock.calls[0][1];
    expect(historyArg.map((t) => t.prompt)).toEqual(['first', 'second']);
  });

  it("rejects continuing another designer's conversation with 403", async () => {
    const conversationRepo = createMockConversationRepo({
      findById: vi.fn().mockResolvedValue({
        id: conversationId.toString(),
        ownerId: new Types.ObjectId(), // someone else's thread
      } as unknown as MentorConversationDocument),
    });
    const ai = createMockAi();
    const service = buildService({ conversationRepo, ai });

    await expect(
      service.chat(ownerId.toString(), 'let me in', conversationId.toString()),
    ).rejects.toMatchObject({ statusCode: 403 });
    expect(ai.chat).not.toHaveBeenCalled();
  });
});

describe('MentorService — conversation history protection', () => {
  it("rejects reading another designer's transcript with 403", async () => {
    const conversationRepo = createMockConversationRepo({
      findById: vi.fn().mockResolvedValue({
        id: conversationId.toString(),
        ownerId: new Types.ObjectId(),
      } as unknown as MentorConversationDocument),
    });
    const historyRepo = createMockHistoryRepo();
    const service = buildService({ conversationRepo, historyRepo });

    await expect(
      service.getTranscript(ownerId.toString(), conversationId.toString()),
    ).rejects.toMatchObject({ statusCode: 403 });
    expect(historyRepo.listByConversation).not.toHaveBeenCalled();
  });

  it("rejects deleting another designer's conversation with 403", async () => {
    const conversationRepo = createMockConversationRepo({
      findById: vi.fn().mockResolvedValue({
        id: conversationId.toString(),
        ownerId: new Types.ObjectId(),
      } as unknown as MentorConversationDocument),
    });
    const service = buildService({ conversationRepo });

    await expect(
      service.deleteConversation(ownerId.toString(), conversationId.toString()),
    ).rejects.toMatchObject({ statusCode: 403 });
    expect(conversationRepo.deleteById).not.toHaveBeenCalled();
  });

  it('cascades: deleting a conversation removes its turns too', async () => {
    const conversationRepo = createMockConversationRepo({
      findById: vi.fn().mockResolvedValue({
        id: conversationId.toString(),
        ownerId,
      } as unknown as MentorConversationDocument),
    });
    const historyRepo = createMockHistoryRepo();
    const service = buildService({ conversationRepo, historyRepo });

    await service.deleteConversation(ownerId.toString(), conversationId.toString());

    expect(historyRepo.deleteByConversation).toHaveBeenCalledWith(conversationId.toString());
    expect(conversationRepo.deleteById).toHaveBeenCalledWith(conversationId.toString());
  });

  it('404s on a conversation that does not exist', async () => {
    const conversationRepo = createMockConversationRepo({
      findById: vi.fn().mockResolvedValue(null),
    });
    const service = buildService({ conversationRepo });

    await expect(
      service.getTranscript(ownerId.toString(), conversationId.toString()),
    ).rejects.toMatchObject({ statusCode: 404 });
  });
});
