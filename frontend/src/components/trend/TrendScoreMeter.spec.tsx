import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { TrendScoreMeter } from '@components/trend/TrendScoreMeter';

describe('TrendScoreMeter', () => {
  it('renders the score as the hero figure with its band and confidence', () => {
    render(<TrendScoreMeter score={89} confidence={96} band="strong" />);
    expect(screen.getByText('89')).toBeInTheDocument();
    expect(screen.getByText('Strongly on-trend')).toBeInTheDocument();
    expect(screen.getByText('96% confidence')).toBeInTheDocument();
  });

  it('exposes the score to assistive tech, not just as a visual arc', () => {
    render(<TrendScoreMeter score={42} confidence={50} band="emerging" />);
    expect(screen.getByRole('img', { name: /trend score 42 out of 100/i })).toBeInTheDocument();
  });

  it('clamps an out-of-range score into 0-100', () => {
    render(<TrendScoreMeter score={140} confidence={10} band="strong" />);
    expect(screen.getByText('100')).toBeInTheDocument();
  });
});
