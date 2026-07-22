import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ProgressRing } from '@components/analytics/ProgressRing';

describe('ProgressRing', () => {
  it('renders the rounded percentage as an accessible label', () => {
    render(<ProgressRing value={42.6} label="Engagement Rate" />);
    expect(screen.getByRole('img', { name: 'Engagement Rate: 43%' })).toBeInTheDocument();
    expect(screen.getByText('Engagement Rate')).toBeInTheDocument();
  });

  it('clamps out-of-range values into 0-100', () => {
    const { rerender } = render(<ProgressRing value={150} label="Rate" />);
    expect(screen.getByRole('img', { name: 'Rate: 100%' })).toBeInTheDocument();
    expect(screen.getByText('100%')).toBeInTheDocument();

    rerender(<ProgressRing value={-20} label="Rate" />);
    expect(screen.getByText('0%')).toBeInTheDocument();
  });
});
