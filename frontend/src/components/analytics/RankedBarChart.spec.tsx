import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { RankedBarChart } from '@components/analytics/RankedBarChart';

describe('RankedBarChart', () => {
  it('renders each term with its count directly labelled', () => {
    render(
      <RankedBarChart
        data={[
          { term: 'Draping', count: 12 },
          { term: 'Pattern Making', count: 8 },
        ]}
      />,
    );
    expect(screen.getByText('Draping')).toBeInTheDocument();
    expect(screen.getByText('12')).toBeInTheDocument();
    expect(screen.getByText('Pattern Making')).toBeInTheDocument();
    expect(screen.getByText('8')).toBeInTheDocument();
  });

  it('shows an empty message rather than an empty chart frame', () => {
    render(<RankedBarChart data={[]} />);
    expect(screen.getByText('Nothing to show yet.')).toBeInTheDocument();
  });

  it('accepts a custom empty message', () => {
    render(<RankedBarChart data={[]} emptyMessage="No skills searched yet." />);
    expect(screen.getByText('No skills searched yet.')).toBeInTheDocument();
  });
});
