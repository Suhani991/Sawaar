import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ProfileCard } from '@components/profile/ProfileCard';
import type { PublicProfile } from '@/types/profile.types';

const baseProfile: PublicProfile = {
  userId: 'user-1',
  username: 'ada_lovelace',
  name: 'Ada Lovelace',
  role: 'designer',
  profileType: 'designer',
  displayName: 'Ada Lovelace',
  headline: 'Sustainable fashion designer',
  bio: null,
  photoUrl: null,
  coverUrl: null,
  availability: null,
  skills: ['Pattern Making', 'Sustainable Design', 'Draping', 'Knitwear', 'Tailoring'],
  softwareSkills: [],
  experience: [],
  education: [],
  socialLinks: {},
  location: null,
  company: null,
  followersCount: 0,
  followingCount: 0,
  portfolioProjectsCount: 3,
  viewsCount: 0,
  createdAt: new Date().toISOString(),
};

function renderWithRouter(profile: PublicProfile) {
  return render(
    <MemoryRouter>
      <ProfileCard profile={profile} />
    </MemoryRouter>,
  );
}

describe('ProfileCard', () => {
  it('renders the display name, username, and headline', () => {
    renderWithRouter(baseProfile);

    expect(screen.getByText('Ada Lovelace')).toBeInTheDocument();
    expect(screen.getByText('@ada_lovelace')).toBeInTheDocument();
    expect(screen.getByText('Sustainable fashion designer')).toBeInTheDocument();
  });

  it('shows at most 4 skill badges even when more are present', () => {
    renderWithRouter(baseProfile);

    const skillBadges = ['Pattern Making', 'Sustainable Design', 'Draping', 'Knitwear'];
    for (const skill of skillBadges) {
      expect(screen.getByText(skill)).toBeInTheDocument();
    }
    expect(screen.queryByText('Tailoring')).not.toBeInTheDocument();
  });

  it('links to the profile-by-username route', () => {
    renderWithRouter(baseProfile);
    expect(screen.getByRole('link')).toHaveAttribute('href', '/profile/ada_lovelace');
  });
});
