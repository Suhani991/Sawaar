import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { CollaborationCard } from '@components/collaborations/CollaborationCard';
import type { Collaboration } from '@/types/collaboration.types';

const baseCollaboration: Collaboration = {
  id: 'collab-1',
  ownerId: 'owner-1',
  title: 'Resort Capsule Collection',
  description: 'Seeking a pattern maker and photographer for a six-look resort capsule.',
  moodBoardUrl: null,
  referenceImages: [],
  requiredSkills: ['Pattern Making', 'Draping', 'Photography'],
  category: 'Resortwear',
  projectType: 'commercial',
  timeline: { startDate: null, endDate: null },
  expectedDeliverables: [],
  visibility: 'public',
  maxTeamSize: 5,
  membersCount: 2,
  status: 'active',
  myRole: null,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

function renderCard(collaboration: Collaboration = baseCollaboration) {
  return render(
    <MemoryRouter>
      <CollaborationCard collaboration={collaboration} />
    </MemoryRouter>,
  );
}

describe('CollaborationCard', () => {
  it('renders the title, category, and required skills', () => {
    renderCard();
    expect(screen.getByText('Resort Capsule Collection')).toBeInTheDocument();
    expect(screen.getByText('Resortwear')).toBeInTheDocument();
    expect(screen.getByText('Pattern Making')).toBeInTheDocument();
    expect(screen.getByText('Photography')).toBeInTheDocument();
  });

  it('links to the collaboration detail route', () => {
    renderCard();
    expect(screen.getByRole('link', { name: 'Resort Capsule Collection' })).toHaveAttribute(
      'href',
      '/collaborations/collab-1',
    );
  });

  it('shows the members-of-max-team-size count', () => {
    renderCard();
    expect(screen.getByText('2/5 members')).toBeInTheDocument();
  });

  it('shows a private badge for private collaborations', () => {
    renderCard({ ...baseCollaboration, visibility: 'private' });
    expect(screen.getByText('Private')).toBeInTheDocument();
  });

  it('does not show a private badge for public collaborations', () => {
    renderCard();
    expect(screen.queryByText('Private')).not.toBeInTheDocument();
  });
});
