import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { PortfolioCard } from '@components/portfolio/PortfolioCard';
import type { PortfolioProject } from '@/types/portfolio.types';

const baseProject: PortfolioProject = {
  id: 'project-1',
  ownerId: 'user-1',
  title: 'Monsoon Collection',
  description: null,
  category: 'Streetwear',
  subcategory: null,
  tags: [],
  designProcess: null,
  materialsUsed: [],
  projectDate: null,
  visibility: 'public',
  thumbnailMediaId: null,
  thumbnailUrl: null,
  mediaCount: 0,
  aggregateAiTags: {
    garmentTypes: [],
    styles: [],
    colorPalette: [],
    fabrics: [],
    keywords: [],
    seasons: [],
    occasions: [],
    patterns: [],
    fashionCategories: [],
  },
  latestTrendScore: null,
  likesCount: 0,
  commentsCount: 0,
  bookmarksCount: 0,
  viewsCount: 0,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

function renderWithRouter(project: PortfolioProject) {
  return render(
    <MemoryRouter>
      <PortfolioCard project={project} />
    </MemoryRouter>,
  );
}

describe('PortfolioCard', () => {
  it('renders the title and category', () => {
    renderWithRouter(baseProject);
    expect(screen.getByText('Monsoon Collection')).toBeInTheDocument();
    expect(screen.getByText('Streetwear')).toBeInTheDocument();
  });

  it('shows a placeholder when there is no thumbnail yet', () => {
    renderWithRouter(baseProject);
    expect(screen.getByText('No media yet')).toBeInTheDocument();
  });

  it('renders the thumbnail image when one is set', () => {
    renderWithRouter({ ...baseProject, thumbnailUrl: 'https://cdn.example/thumb.jpg' });
    expect(screen.getByRole('img', { name: 'Monsoon Collection' })).toHaveAttribute(
      'src',
      'https://cdn.example/thumb.jpg',
    );
  });

  it('shows a visibility badge for non-public projects', () => {
    renderWithRouter({ ...baseProject, visibility: 'private' });
    expect(screen.getByText('private')).toBeInTheDocument();
  });

  it('links to the project detail route', () => {
    renderWithRouter(baseProject);
    expect(screen.getByRole('link')).toHaveAttribute('href', '/portfolio/project-1');
  });
});
