import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MentorRecommendationView } from '@components/mentor/MentorRecommendation';
import type { MentorRecommendation, MentorTask } from '@/types/mentor.types';

function rec(task: MentorTask, payload: Record<string, unknown>): MentorRecommendation {
  return {
    id: 'rec-1',
    task,
    projectId: null,
    payload,
    cached: false,
    createdAt: new Date().toISOString(),
  };
}

describe('MentorRecommendationView', () => {
  it('renders a portfolio review with its four scores', () => {
    render(
      <MentorRecommendationView
        recommendation={rec('portfolio_review', {
          summary: 'Focused minimalist portfolio.',
          strengths: ['Consistent palette'],
          weaknesses: ['Missing descriptions'],
          suggestions: ['Write descriptions'],
          scores: { professionalism: 70, presentation: 65, creativity: 80, technical: 60 },
        })}
      />,
    );

    expect(screen.getByText('Focused minimalist portfolio.')).toBeInTheDocument();
    expect(screen.getByText('Consistent palette')).toBeInTheDocument();
    expect(screen.getByText('Missing descriptions')).toBeInTheDocument();
    expect(screen.getByText('Creativity')).toBeInTheDocument();
    expect(screen.getByText('80')).toBeInTheDocument();
  });

  it('renders a career roadmap as an ordered timeline of phases', () => {
    render(
      <MentorRecommendationView
        recommendation={rec('career_roadmap', {
          summary: 'Strong base.',
          recommendedSkills: ['Tailoring'],
          phases: [
            {
              title: 'Foundations',
              timeframe: '0-3 months',
              focus: 'Build tailoring depth.',
              courses: ['Tailoring 101'],
              projectIdeas: ['Structured blazer'],
            },
          ],
          progression: ['Junior Designer', 'Designer'],
        })}
      />,
    );

    expect(screen.getByText('Foundations')).toBeInTheDocument();
    expect(screen.getByText('0-3 months')).toBeInTheDocument();
    expect(screen.getByText(/Tailoring 101/)).toBeInTheDocument();
    expect(screen.getByText('Junior Designer')).toBeInTheDocument();
  });

  it('renders interview questions with their sample answers', () => {
    render(
      <MentorRecommendationView
        recommendation={rec('interview_prep', {
          summary: 'Expect craft questions.',
          questions: [{ question: 'Walk me through your process.', sampleAnswer: 'I begin with research.' }],
          presentationTips: ['Lead with your strongest project'],
        })}
      />,
    );

    expect(screen.getByText('Walk me through your process.')).toBeInTheDocument();
    expect(screen.getByText('I begin with research.')).toBeInTheDocument();
    expect(screen.getByText('Lead with your strongest project')).toBeInTheDocument();
  });

  it('renders portfolio tips with their priority', () => {
    render(
      <MentorRecommendationView
        recommendation={rec('portfolio_tips', {
          summary: 'Lighting is the gap.',
          tips: [{ title: 'Improve lighting', detail: 'Shoot flat-lays in daylight.', priority: 'high' }],
        })}
      />,
    );

    expect(screen.getByText('Improve lighting')).toBeInTheDocument();
    expect(screen.getByText('high')).toBeInTheDocument();
  });

  it('renders a generated project description with keywords and hashtags', () => {
    render(
      <MentorRecommendationView
        recommendation={rec('project_description', {
          description: 'A monochrome capsule.',
          storytelling: 'Born from monsoon light.',
          keywords: ['minimalist'],
          hashtags: ['#quietluxury'],
          seoSummary: 'A minimalist monsoon capsule.',
        })}
      />,
    );

    expect(screen.getByText('A monochrome capsule.')).toBeInTheDocument();
    expect(screen.getByText('#quietluxury')).toBeInTheDocument();
  });
});
