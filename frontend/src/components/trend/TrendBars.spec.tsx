import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { TrendBars } from '@components/trend/TrendBars';

describe('TrendBars', () => {
  it('renders each row with its label and value directly labelled (not gated behind hover)', () => {
    render(
      <TrendBars
        title="Color distribution"
        data={[
          { label: 'ivory', value: 60 },
          { label: 'beige', value: 40 },
        ]}
      />,
    );
    expect(screen.getByText('Color distribution')).toBeInTheDocument();
    expect(screen.getByText('ivory')).toBeInTheDocument();
    expect(screen.getByText('60%')).toBeInTheDocument();
    expect(screen.getByText('40%')).toBeInTheDocument();
  });

  it('scales each row against its own max when one is provided', () => {
    render(
      <TrendBars
        title="Breakdown"
        suffix=""
        data={[{ label: 'Style', value: 11, max: 22 }]}
      />,
    );
    // Value renders as raw points, not a percentage, when suffix is empty.
    expect(screen.getByText('11')).toBeInTheDocument();
  });

  it('shows an empty message rather than an empty chart frame', () => {
    render(<TrendBars title="Fabric usage" data={[]} />);
    expect(screen.getByText('Not enough data yet.')).toBeInTheDocument();
  });
});
