import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { NotificationCard } from '@components/notifications/NotificationCard';
import type { NotificationGroup } from '@/types/notification.types';

const baseNotification: NotificationGroup = {
  id: 'group-1',
  category: 'feed',
  type: 'like_received',
  priority: 'low',
  count: 1,
  sampleActors: [],
  title: 'New like',
  body: 'Aria liked your portfolio project.',
  link: '/portfolio/project-1',
  metadata: {},
  isRead: false,
  isArchived: false,
  lastEventAt: new Date().toISOString(),
  createdAt: new Date().toISOString(),
};

function renderCard(overrides: Partial<NotificationGroup> = {}) {
  const onMarkRead = vi.fn<(id: string) => void>();
  const onArchive = vi.fn<(id: string) => void>();
  const onDelete = vi.fn<(id: string) => void>();
  render(
    <MemoryRouter>
      <NotificationCard
        notification={{ ...baseNotification, ...overrides }}
        onMarkRead={onMarkRead}
        onArchive={onArchive}
        onDelete={onDelete}
      />
    </MemoryRouter>,
  );
  return { onMarkRead, onArchive, onDelete };
}

describe('NotificationCard', () => {
  it('renders the title and body', () => {
    renderCard();
    expect(screen.getByText('New like')).toBeInTheDocument();
    expect(screen.getByText('Aria liked your portfolio project.')).toBeInTheDocument();
  });

  it('shows a count badge once the group has more than one event', () => {
    renderCard({ count: 8, body: 'Aria and 7 other designers liked your portfolio project.' });
    expect(screen.getByText('×8')).toBeInTheDocument();
  });

  it('marks itself read when clicked while unread', () => {
    const { onMarkRead } = renderCard({ isRead: false });
    fireEvent.click(screen.getByText('New like'));
    expect(onMarkRead).toHaveBeenCalledWith('group-1');
  });

  it('does not re-mark as read once already read', () => {
    const { onMarkRead } = renderCard({ isRead: true });
    fireEvent.click(screen.getByText('New like'));
    expect(onMarkRead).not.toHaveBeenCalled();
  });

  it('archives via the hover action', () => {
    const { onArchive } = renderCard();
    fireEvent.click(screen.getByTitle('Archive'));
    expect(onArchive).toHaveBeenCalledWith('group-1');
  });

  it('deletes via the hover action', () => {
    const { onDelete } = renderCard();
    fireEvent.click(screen.getByTitle('Delete'));
    expect(onDelete).toHaveBeenCalledWith('group-1');
  });
});
