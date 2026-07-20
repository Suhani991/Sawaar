import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { JobCard } from '@components/jobs/JobCard';
import { interactionApi } from '@/api/interaction.api';
import type { Job } from '@/types/job.types';

vi.mock('@/api/interaction.api', () => ({
  interactionApi: {
    toggleBookmark: vi.fn(),
  },
}));

const baseJob: Job = {
  id: 'job-1',
  recruiterId: 'recruiter-1',
  title: 'Senior Pattern Maker',
  companyName: 'Atelier Noir',
  description: 'Join our couture team.',
  category: 'Womenswear',
  requiredSkills: ['Pattern Making', 'Draping'],
  preferredSkills: [],
  experienceLevel: 'senior',
  location: { city: 'Paris', remote: false },
  type: 'full-time',
  salaryRange: null,
  deadline: null,
  status: 'open',
  applicationsCount: 3,
  viewsCount: 42,
  bookmarksCount: 2,
  bookmarkedByMe: false,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

function renderCard(job: Job = baseJob) {
  return render(
    <MemoryRouter>
      <JobCard job={job} />
    </MemoryRouter>,
  );
}

describe('JobCard', () => {
  it('renders the job title, company, and required skills', () => {
    renderCard();
    expect(screen.getByText('Senior Pattern Maker')).toBeInTheDocument();
    expect(screen.getByText(/Atelier Noir/)).toBeInTheDocument();
    expect(screen.getByText('Pattern Making')).toBeInTheDocument();
  });

  it('links to the job detail route', () => {
    renderCard();
    expect(screen.getByRole('link', { name: 'Senior Pattern Maker' })).toHaveAttribute(
      'href',
      '/jobs/browse/job-1',
    );
  });

  it('toggles the save button optimistically and reconciles with the server result', async () => {
    vi.mocked(interactionApi.toggleBookmark).mockResolvedValue({ bookmarked: true });
    renderCard();

    const saveButton = screen.getByRole('button', { name: 'Save job' });
    expect(saveButton).toHaveTextContent('2');

    fireEvent.click(saveButton);
    expect(saveButton).toHaveTextContent('3');

    await waitFor(() => expect(interactionApi.toggleBookmark).toHaveBeenCalledWith('job', 'job-1'));
    expect(saveButton).toHaveTextContent('3');
  });

  it('rolls back the save count if the toggle request fails', async () => {
    vi.mocked(interactionApi.toggleBookmark).mockRejectedValue(new Error('network error'));
    renderCard();

    const saveButton = screen.getByRole('button', { name: 'Save job' });
    fireEvent.click(saveButton);

    await waitFor(() => expect(saveButton).toHaveTextContent('2'));
  });
});
