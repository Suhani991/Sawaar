import { describe, it, expect } from 'vitest';
import { parseMentorResponse } from '@services/ai/mentor/response-schemas';

const validReview = {
  summary: 'A focused portfolio with clear minimalist direction.',
  strengths: ['Consistent neutral palette'],
  weaknesses: ['Two projects have no description'],
  suggestions: ['Write descriptions for every project'],
  scores: { professionalism: 70, presentation: 65, creativity: 80, technical: 60 },
};

describe('parseMentorResponse — the AI trust boundary', () => {
  it('parses a well-formed portfolio review', () => {
    const result = parseMentorResponse('portfolio_review', JSON.stringify(validReview));
    expect(result.scores.creativity).toBe(80);
    expect(result.strengths).toHaveLength(1);
  });

  it('throws on non-JSON', () => {
    expect(() => parseMentorResponse('portfolio_review', 'sorry, I cannot')).toThrow(
      /was not valid JSON/,
    );
  });

  it('rejects an out-of-range score rather than storing it', () => {
    const bad = { ...validReview, scores: { ...validReview.scores, creativity: 150 } };
    expect(() => parseMentorResponse('portfolio_review', JSON.stringify(bad))).toThrow(
      /failed schema validation/,
    );
  });

  it('rejects a review with no strengths (the model must commit to something)', () => {
    const bad = { ...validReview, strengths: [] };
    expect(() => parseMentorResponse('portfolio_review', JSON.stringify(bad))).toThrow(
      /failed schema validation/,
    );
  });

  it('validates each task against its OWN schema, not a shared one', () => {
    // A valid portfolio_review is NOT a valid career_roadmap.
    expect(() => parseMentorResponse('career_roadmap', JSON.stringify(validReview))).toThrow(
      /failed schema validation/,
    );
  });

  it('parses a career roadmap with phases', () => {
    const roadmap = {
      summary: 'Solid base, needs tailoring depth.',
      recommendedSkills: ['Tailoring'],
      phases: [
        {
          title: 'Foundations',
          timeframe: '0-3 months',
          focus: 'Build structured tailoring skills.',
          courses: ['Savile Row tailoring basics'],
          projectIdeas: ['A structured blazer study'],
        },
      ],
      progression: ['Junior Designer', 'Designer'],
    };
    const result = parseMentorResponse('career_roadmap', JSON.stringify(roadmap));
    expect(result.phases[0].courses).toEqual(['Savile Row tailoring basics']);
  });

  it('defaults optional roadmap arrays when the model omits them', () => {
    const roadmap = {
      summary: 'ok',
      recommendedSkills: ['Tailoring'],
      phases: [{ title: 'P1', timeframe: '0-3m', focus: 'focus' }],
      progression: ['Junior'],
    };
    const result = parseMentorResponse('career_roadmap', JSON.stringify(roadmap));
    expect(result.phases[0].courses).toEqual([]);
    expect(result.phases[0].projectIdeas).toEqual([]);
  });

  it('rejects an invalid tip priority', () => {
    const tips = {
      summary: 'ok',
      tips: [{ title: 'Lighting', detail: 'Improve it', priority: 'urgent' }],
    };
    expect(() => parseMentorResponse('portfolio_tips', JSON.stringify(tips))).toThrow(
      /failed schema validation/,
    );
  });
});
