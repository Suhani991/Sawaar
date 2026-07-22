import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { InsightList } from '@components/analytics/InsightList';

describe('InsightList', () => {
  it('renders every insight message', () => {
    render(
      <InsightList
        insights={[
          { id: 'a', message: 'Your portfolio views increased by 18% this week.', tone: 'positive', metric: 'portfolioViews' },
          { id: 'b', message: 'Keep building your portfolio.', tone: 'neutral', metric: 'none' },
        ]}
      />,
    );
    expect(screen.getByText('Your portfolio views increased by 18% this week.')).toBeInTheDocument();
    expect(screen.getByText('Keep building your portfolio.')).toBeInTheDocument();
  });

  it('renders the heading even when there are no insights', () => {
    render(<InsightList insights={[]} />);
    expect(screen.getByText('AI Insights')).toBeInTheDocument();
  });
});
