import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SkillBadge } from '@components/profile/SkillBadge';

describe('SkillBadge', () => {
  it('renders the skill text', () => {
    render(<SkillBadge skill="Pattern Making" />);
    expect(screen.getByText('Pattern Making')).toBeInTheDocument();
  });
});
