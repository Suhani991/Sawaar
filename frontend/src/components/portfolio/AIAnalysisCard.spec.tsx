import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { AIAnalysisCard } from '@components/portfolio/AIAnalysisCard';
import { portfolioApi } from '@/api/portfolio.api';
import type { AiAnalysis } from '@/types/portfolio.types';

vi.mock('@/api/portfolio.api', () => ({
  portfolioApi: {
    retryAnalysis: vi.fn(),
  },
}));

function fakeAnalysis(overrides: Partial<AiAnalysis> = {}): AiAnalysis {
  return {
    id: 'analysis-1',
    mediaId: 'media-1',
    status: 'completed',
    provider: 'gemini',
    garmentType: 'oversized hoodie',
    style: 'streetwear',
    colorPalette: ['black', 'grey'],
    primaryColor: 'black',
    secondaryColors: ['grey'],
    fabric: 'cotton fleece',
    pattern: 'solid',
    fit: 'oversized',
    sleeveType: null,
    neckline: null,
    occasion: 'casual',
    season: 'winter',
    genderCategory: 'unisex',
    fashionCategory: 'outerwear',
    keywords: ['streetwear', 'minimal'],
    confidenceScore: 94,
    summary: 'A monochrome oversized streetwear hoodie.',
    errorMessage: null,
    retryCount: 0,
    analyzedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('AIAnalysisCard', () => {
  it('shows a pending indicator when there is no analysis yet', () => {
    render(<AIAnalysisCard mediaId="media-1" analysis={null} isOwner={false} onRetried={vi.fn()} />);
    expect(screen.getByText(/analyzing this image/i)).toBeInTheDocument();
  });

  it('renders the full breakdown for a completed analysis', () => {
    render(
      <AIAnalysisCard mediaId="media-1" analysis={fakeAnalysis()} isOwner={false} onRetried={vi.fn()} />,
    );
    expect(screen.getByText('A monochrome oversized streetwear hoodie.')).toBeInTheDocument();
    expect(screen.getByText('oversized hoodie')).toBeInTheDocument();
    expect(screen.getByText('94% confidence')).toBeInTheDocument();
    expect(screen.getAllByText('streetwear').length).toBeGreaterThan(0);
    expect(screen.getByText('cotton fleece')).toBeInTheDocument();
  });

  it('shows the error message for a failed analysis but hides retry from non-owners', () => {
    render(
      <AIAnalysisCard
        mediaId="media-1"
        analysis={fakeAnalysis({ status: 'failed', errorMessage: 'Gemini timed out' })}
        isOwner={false}
        onRetried={vi.fn()}
      />,
    );
    expect(screen.getByText(/gemini timed out/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /retry analysis/i })).not.toBeInTheDocument();
  });

  it('lets the owner retry a failed analysis and reports the updated result', async () => {
    const retried = fakeAnalysis();
    vi.mocked(portfolioApi.retryAnalysis).mockResolvedValue(retried);
    const onRetried = vi.fn();

    render(
      <AIAnalysisCard
        mediaId="media-1"
        analysis={fakeAnalysis({ status: 'failed', errorMessage: 'boom' })}
        isOwner
        onRetried={onRetried}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /retry analysis/i }));

    await waitFor(() => expect(onRetried).toHaveBeenCalledWith(retried));
    expect(portfolioApi.retryAnalysis).toHaveBeenCalledWith('media-1');
  });
});
