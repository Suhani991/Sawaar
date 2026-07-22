import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { StatCard } from '@components/analytics/StatCard';

describe('StatCard', () => {
  it('renders the label and a compacted large value', () => {
    render(<StatCard label="Portfolio Views" value={12500} />);
    expect(screen.getByText('Portfolio Views')).toBeInTheDocument();
    expect(screen.getByText('12.5K')).toBeInTheDocument();
  });

  it('shows a positive delta in the up direction', () => {
    render(<StatCard label="Followers" value={20} deltaPct={15} />);
    expect(screen.getByText(/▲ 15%/)).toBeInTheDocument();
  });

  it('shows a negative delta in the down direction', () => {
    render(<StatCard label="Followers" value={20} deltaPct={-8} />);
    expect(screen.getByText(/▼ 8%/)).toBeInTheDocument();
  });

  it('omits the delta badge when there is no baseline (null) or no change (0)', () => {
    const { rerender } = render(<StatCard label="Followers" value={20} deltaPct={null} />);
    expect(screen.queryByText(/▲|▼/)).not.toBeInTheDocument();

    rerender(<StatCard label="Followers" value={20} deltaPct={0} />);
    expect(screen.queryByText(/▲|▼/)).not.toBeInTheDocument();
  });
});
