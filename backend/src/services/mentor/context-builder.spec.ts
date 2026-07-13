import { describe, it, expect, vi } from 'vitest';
import { Types } from 'mongoose';
import { MentorContextBuilder } from '@services/mentor/context-builder';
import type { IProfileRepository } from '@interfaces/profile-repository.interface';
import type { IPortfolioProjectRepository } from '@interfaces/portfolio-project-repository.interface';
import type { IAIAnalysisRepository } from '@interfaces/ai-analysis-repository.interface';
import type { ITrendScoreRepository } from '@interfaces/trend-score-repository.interface';
import type { ProfileDocument } from '@models/profile.model';
import type { PortfolioProjectDocument } from '@models/portfolio-project.model';
import type { AIImageAnalysisDocument } from '@models/ai-image-analysis.model';
import type { TrendScoreDocument } from '@models/trend-score.model';

const ownerId = new Types.ObjectId().toString();

function fakeProfile(overrides: Partial<ProfileDocument> = {}): ProfileDocument {
  return {
    displayName: 'Ada',
    headline: null,
    bio: null,
    skills: [],
    softwareSkills: [],
    experience: [],
    education: [],
    careerGoals: null,
    jobInterests: [],
    ...overrides,
  } as unknown as ProfileDocument;
}

function fakeProject(i: number): PortfolioProjectDocument {
  return {
    id: `project-${i}`,
    title: `Project ${i}`,
    category: 'Luxury Fashion',
    description: null,
    mediaCount: 3,
    aggregateAiTags: { garmentTypes: [], styles: [], colorPalette: [], fabrics: [], keywords: [] },
    latestTrendScore: null,
    createdAt: new Date(2026, 0, i + 1),
  } as unknown as PortfolioProjectDocument;
}

function fakeAnalysis(style: string, fabric: string): AIImageAnalysisDocument {
  return { style, fabric, colorPalette: ['ivory'] } as unknown as AIImageAnalysisDocument;
}

function buildBuilder(o: {
  profile?: ProfileDocument | null;
  projects?: PortfolioProjectDocument[];
  analyses?: AIImageAnalysisDocument[];
  trend?: TrendScoreDocument | null;
} = {}) {
  const profileRepo = {
    findByUserId: vi.fn().mockResolvedValue(o.profile === undefined ? fakeProfile() : o.profile),
  } as unknown as IProfileRepository;
  const projectRepo = {
    findAllByOwner: vi.fn().mockResolvedValue(o.projects ?? []),
  } as unknown as IPortfolioProjectRepository;
  const analysisRepo = {
    findCompletedByOwner: vi.fn().mockResolvedValue(o.analyses ?? []),
  } as unknown as IAIAnalysisRepository;
  const trendRepo = {
    findByOwner: vi.fn().mockResolvedValue(o.trend ?? null),
  } as unknown as ITrendScoreRepository;

  return new MentorContextBuilder(profileRepo, projectRepo, analysisRepo, trendRepo);
}

describe('MentorContextBuilder', () => {
  it('requires a profile before the mentor can say anything useful', async () => {
    const builder = buildBuilder({ profile: null });
    await expect(builder.build(ownerId)).rejects.toMatchObject({ statusCode: 400 });
  });

  it('caps projects at 8 so the prompt stays bounded regardless of portfolio size', async () => {
    const projects = Array.from({ length: 30 }, (_, i) => fakeProject(i));
    const context = await buildBuilder({ projects }).build(ownerId);

    expect(context.projects).toHaveLength(8);
    // …but the true total is still reported to the model.
    expect(context.projectCount).toBe(30);
  });

  it('keeps the NEWEST projects when capping', async () => {
    const projects = Array.from({ length: 10 }, (_, i) => fakeProject(i));
    const context = await buildBuilder({ projects }).build(ownerId);
    // fakeProject(9) has the latest createdAt.
    expect(context.projects[0].title).toBe('Project 9');
  });

  it('summarises recurring StyleSense signals by prevalence', async () => {
    const analyses = [
      fakeAnalysis('minimalist', 'linen'),
      fakeAnalysis('minimalist', 'linen'),
      fakeAnalysis('streetwear', 'denim'),
    ];
    const context = await buildBuilder({ analyses }).build(ownerId);

    expect(context.styleTags[0]).toBe('minimalist');
    expect(context.fabricTags[0]).toBe('linen');
    expect(context.analyzedImageCount).toBe(3);
  });

  it('sends only a boolean for description presence, not the description text (token cost)', async () => {
    const withDescription = {
      ...fakeProject(1),
      description: 'a very long description '.repeat(100),
    } as unknown as PortfolioProjectDocument;

    const context = await buildBuilder({ projects: [withDescription] }).build(ownerId);

    expect(context.projects[0].hasDescription).toBe(true);
    expect(JSON.stringify(context)).not.toContain('a very long description');
  });

  it('includes the TrendPulse report when one exists', async () => {
    const trend = {
      overallScore: 83,
      datasetSeason: 'Quiet Luxury',
      strengths: [{ label: 'minimalist' }],
      recommendations: ['Explore silk'],
    } as unknown as TrendScoreDocument;

    const context = await buildBuilder({ trend }).build(ownerId);

    expect(context.trend).toEqual(
      expect.objectContaining({ score: 83, band: 'strong', strengths: ['minimalist'] }),
    );
  });

  it('reports trend as null (not a fabricated score) when TrendPulse has never run', async () => {
    const context = await buildBuilder({ trend: null }).build(ownerId);
    expect(context.trend).toBeNull();
  });
});
