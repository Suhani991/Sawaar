import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { AdminReportsPage } from '@pages/admin/AdminReportsPage';
import { adminApi } from '@/api/admin.api';
import type { AdminReport } from '@/types/admin.types';

vi.mock('@/api/admin.api', () => ({
  adminApi: {
    listReports: vi.fn(),
    resolveReport: vi.fn(),
    dismissReport: vi.fn(),
    moderateContent: vi.fn(),
  },
}));

function makeReport(overrides: Partial<AdminReport> = {}): AdminReport {
  return {
    id: 'report-1',
    reporterId: 'reporter-1',
    targetType: 'post',
    targetId: 'post-1',
    reason: 'spam',
    details: 'This looks like spam',
    status: 'open',
    createdAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(adminApi.listReports).mockResolvedValue({ items: [makeReport()], nextCursor: null, hasMore: false });
  vi.mocked(adminApi.resolveReport).mockResolvedValue(makeReport({ status: 'resolved' }));
  vi.mocked(adminApi.dismissReport).mockResolvedValue(makeReport({ status: 'dismissed' }));
});

describe('AdminReportsPage', () => {
  it('renders the open report queue', async () => {
    render(<AdminReportsPage />);
    expect(await screen.findByText('This looks like spam')).toBeInTheDocument();
    expect(screen.getByText('spam')).toBeInTheDocument();
  });

  it('resolves a report and reloads the queue', async () => {
    render(<AdminReportsPage />);

    await screen.findByText('This looks like spam');
    fireEvent.click(screen.getByRole('button', { name: 'Resolve' }));

    const dialog = await screen.findByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('Resolution note (optional)'), {
      target: { value: 'handled manually' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Resolve' }));

    await waitFor(() => expect(adminApi.resolveReport).toHaveBeenCalledWith('report-1', 'handled manually'));
  });

  it('takes a "hide content" moderation action tied to the report', async () => {
    render(<AdminReportsPage />);

    await screen.findByText('This looks like spam');
    fireEvent.click(screen.getByRole('button', { name: 'Hide Content' }));

    const dialog = await screen.findByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('Note (optional)'), { target: { value: 'policy violation' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Hide' }));

    await waitFor(() =>
      expect(adminApi.moderateContent).toHaveBeenCalledWith('post', 'post-1', 'hide', {
        reportId: 'report-1',
        note: 'policy violation',
      }),
    );
  });

  it('shows a message instead of an empty list when there are no reports', async () => {
    vi.mocked(adminApi.listReports).mockResolvedValue({ items: [], nextCursor: null, hasMore: false });
    render(<AdminReportsPage />);

    expect(await screen.findByText('No reports found')).toBeInTheDocument();
  });
});
