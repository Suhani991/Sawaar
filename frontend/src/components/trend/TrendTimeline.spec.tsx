import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { TrendTimeline } from '@components/trend/TrendTimeline';
import type { TrendHistoryPoint } from '@/types/trend.types';

function point(overrides: Partial<TrendHistoryPoint> = {}): TrendHistoryPoint {
  return {
    overallScore: 70,
    confidence: 80,
    datasetVersion: 'v2025.1',
    projectsAnalyzed: 3,
    computedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('TrendTimeline', () => {
  it('prompts to build history when there is none', () => {
    render(<TrendTimeline history={[]} />);
    expect(screen.getByText(/no history yet/i)).toBeInTheDocument();
  });

  it('renders the chart with an accessible description of the latest score', () => {
    render(
      <TrendTimeline
        history={[point({ overallScore: 60 }), point({ overallScore: 88, computedAt: '2026-02-01T00:00:00.000Z' })]}
      />,
    );
    expect(
      screen.getByRole('img', { name: /latest score 88 out of 100/i }),
    ).toBeInTheDocument();
  });

  it('provides a table view so no value is reachable only by hovering', () => {
    render(<TrendTimeline history={[point({ overallScore: 73, confidence: 91 })]} />);
    expect(screen.getByText('View data')).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Score' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: '73' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: '91%' })).toBeInTheDocument();
  });

  it('renders a single data point without a connecting line', () => {
    const { container } = render(<TrendTimeline history={[point()]} />);
    expect(container.querySelectorAll('circle')).toHaveLength(1);
  });
});
