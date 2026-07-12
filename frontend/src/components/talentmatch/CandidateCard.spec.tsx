import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { CandidateCard } from '@components/talentmatch/CandidateCard';
import type { JobRecommendation } from '@/types/talentmatch.types';

const baseRecommendation: JobRecommendation = {
  id: 'rec-1',
  jobId: 'job-1',
  designer: {
    userId: 'user-1',
    username: 'ada_d',
    displayName: 'Ada Lovelace',
    headline: 'Senior fashion designer',
    photoUrl: null,
  },
  score: 93,
  deterministicScore: 90,
  confidence: 88,
  matchedSkills: ['Pattern Making', 'Draping'],
  missingSkills: ['Illustrator'],
  portfolioStrength: 82,
  breakdown: {
    requiredSkills: 25,
    preferredSkills: 8,
    portfolioCategory: 10,
    styleSenseTags: 12,
    trendScore: 9,
    experienceLevel: 10,
    softwareSkills: 4,
    portfolioQuality: 4,
    education: 5,
  },
  summary: 'Excellent match. Strong luxury fashion portfolio.',
  reasons: ['Matches 5 of 6 required skills.', 'Recent Trend Score is high.'],
  interviewPriority: 'high',
  rank: 1,
  topProject: { id: 'project-1', title: 'Monsoon Collection', thumbnailUrl: 'https://cdn.example/thumb.jpg' },
  computedAt: new Date().toISOString(),
  expiresAt: new Date().toISOString(),
};

function renderWithRouter(recommendation: JobRecommendation) {
  return render(
    <MemoryRouter>
      <CandidateCard recommendation={recommendation} />
    </MemoryRouter>,
  );
}

describe('CandidateCard', () => {
  it('renders the designer name, score, and rank', () => {
    renderWithRouter(baseRecommendation);
    expect(screen.getByText('Ada Lovelace')).toBeInTheDocument();
    expect(screen.getByText('93%')).toBeInTheDocument();
    expect(screen.getByText('#1')).toBeInTheDocument();
  });

  it('renders the AI summary and reasons', () => {
    renderWithRouter(baseRecommendation);
    expect(screen.getByText('Excellent match. Strong luxury fashion portfolio.')).toBeInTheDocument();
    expect(screen.getByText('Recent Trend Score is high.')).toBeInTheDocument();
  });

  it('renders matched and missing skills', () => {
    renderWithRouter(baseRecommendation);
    expect(screen.getByText('Pattern Making')).toBeInTheDocument();
    expect(screen.getByText('Illustrator')).toBeInTheDocument();
  });

  it('shows the interview priority badge', () => {
    renderWithRouter(baseRecommendation);
    expect(screen.getByText('high priority')).toBeInTheDocument();
  });

  it('links the designer name to their public profile', () => {
    renderWithRouter(baseRecommendation);
    expect(screen.getByRole('link', { name: 'Ada Lovelace' })).toHaveAttribute(
      'href',
      '/profile/ada_d',
    );
  });

  it('does not render a portfolio preview image when there is no thumbnail', () => {
    renderWithRouter({ ...baseRecommendation, topProject: null });
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });
});
