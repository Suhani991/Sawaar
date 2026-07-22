import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ActivityLineChart } from '@components/analytics/ActivityLineChart';
import type { ActivityPoint } from '@/types/analytics.types';

function point(overrides: Partial<ActivityPoint> = {}): ActivityPoint {
  return {
    periodStart: '2026-01-01T00:00:00.000Z',
    metrics: { totalLikes: 5 },
    ...overrides,
  };
}

describe('ActivityLineChart', () => {
  it('prompts when there is no data yet', () => {
    render(<ActivityLineChart data={[]} series={[{ key: 'totalLikes', name: 'Likes' }]} />);
    expect(screen.getByText(/not enough data yet/i)).toBeInTheDocument();
  });

  it('renders an accessible description naming every series', () => {
    render(
      <ActivityLineChart
        data={[point(), point({ periodStart: '2026-01-08T00:00:00.000Z', metrics: { totalLikes: 9 } })]}
        series={[{ key: 'totalLikes', name: 'Likes' }]}
      />,
    );
    expect(screen.getByRole('img', { name: /likes over 2 periods/i })).toBeInTheDocument();
  });

  it('omits the legend for a single series but shows one for two or more', () => {
    const data = [point()];

    const { rerender } = render(<ActivityLineChart data={data} series={[{ key: 'totalLikes', name: 'Likes' }]} />);
    expect(screen.queryByTestId('chart-legend')).not.toBeInTheDocument();

    rerender(
      <ActivityLineChart
        data={[{ periodStart: '2026-01-01T00:00:00.000Z', metrics: { totalLikes: 5, totalComments: 2 } }]}
        series={[
          { key: 'totalLikes', name: 'Likes' },
          { key: 'totalComments', name: 'Comments' },
        ]}
      />,
    );
    expect(screen.getByTestId('chart-legend')).toBeInTheDocument();
  });

  it('provides a table view so no value is reachable only by hovering', () => {
    render(<ActivityLineChart data={[point()]} series={[{ key: 'totalLikes', name: 'Likes' }]} />);
    expect(screen.getByText('View data')).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Likes' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: '5' })).toBeInTheDocument();
  });
});
