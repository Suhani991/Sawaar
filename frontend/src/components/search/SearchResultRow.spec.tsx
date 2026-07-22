import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { SearchResultRow } from '@components/search/SearchResultRow';

describe('SearchResultRow', () => {
  it('renders the title and subtitle', () => {
    render(
      <MemoryRouter>
        <SearchResultRow to="/portfolio/1" title="Monsoon Collection" subtitle="Streetwear" />
      </MemoryRouter>,
    );
    expect(screen.getByText('Monsoon Collection')).toBeInTheDocument();
    expect(screen.getByText('Streetwear')).toBeInTheDocument();
  });

  it('renders a fallback glyph when no image is provided', () => {
    render(
      <MemoryRouter>
        <SearchResultRow to="/jobs/browse/1" title="Lead Designer" icon="💼" />
      </MemoryRouter>,
    );
    expect(screen.getByText('💼')).toBeInTheDocument();
  });

  it('calls onClick when the row is activated', () => {
    const onClick = vi.fn();
    render(
      <MemoryRouter>
        <SearchResultRow to="/collaborations/1" title="Bridal Capsule" onClick={onClick} />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByText('Bridal Capsule'));
    expect(onClick).toHaveBeenCalled();
  });
});
