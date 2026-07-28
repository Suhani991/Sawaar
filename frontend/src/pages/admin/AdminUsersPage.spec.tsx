import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { AdminUsersPage } from '@pages/admin/AdminUsersPage';
import { adminApi } from '@/api/admin.api';
import type { AdminUser } from '@/types/admin.types';

let mockRole: 'admin' | 'super_admin' = 'super_admin';

vi.mock('@hooks/useAuth', () => ({
  useAuth: () => ({ user: { id: 'admin-1', role: mockRole }, isAuthenticated: true, isLoading: false }),
}));

vi.mock('@/api/admin.api', () => ({
  adminApi: {
    listUsers: vi.fn(),
    suspendUser: vi.fn(),
    reactivateUser: vi.fn(),
    setUserVerified: vi.fn(),
    resetUserPassword: vi.fn(),
    deleteUser: vi.fn(),
    getUserActivity: vi.fn(),
  },
}));

function makeUser(overrides: Partial<AdminUser> = {}): AdminUser {
  return {
    id: 'user-1',
    name: 'Ada Lovelace',
    username: 'ada_lovelace',
    email: 'ada@example.com',
    role: 'designer',
    isVerified: false,
    isSuspended: false,
    suspendedReason: null,
    lastLoginAt: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(adminApi.listUsers).mockResolvedValue({ items: [makeUser()], totalItems: 1, page: 1, limit: 20, totalPages: 1 });
  vi.mocked(adminApi.suspendUser).mockResolvedValue(makeUser({ isSuspended: true }));
});

describe('AdminUsersPage', () => {
  it('renders the user list', async () => {
    render(<AdminUsersPage />);
    expect(await screen.findByText('Ada Lovelace')).toBeInTheDocument();
    expect(screen.getByText(/@ada_lovelace/)).toBeInTheDocument();
  });

  it('suspends a user after confirming the modal, then reloads the list', async () => {
    render(<AdminUsersPage />);

    await screen.findByText('Ada Lovelace');
    fireEvent.click(screen.getByRole('button', { name: 'Suspend' }));

    const dialog = await screen.findByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('Reason (optional)'), { target: { value: 'policy violation' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Suspend' }));

    await waitFor(() => expect(adminApi.suspendUser).toHaveBeenCalledWith('user-1', 'policy violation'));
    expect(adminApi.listUsers).toHaveBeenCalledTimes(2);
  });

  it('does not suspend when the admin cancels the modal', async () => {
    render(<AdminUsersPage />);

    await screen.findByText('Ada Lovelace');
    fireEvent.click(screen.getByRole('button', { name: 'Suspend' }));

    const dialog = await screen.findByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));

    expect(adminApi.suspendUser).not.toHaveBeenCalled();
  });

  it('shows the Delete action only for a SUPER_ADMIN viewer', async () => {
    mockRole = 'admin';
    render(<AdminUsersPage />);
    await screen.findByText('Ada Lovelace');
    expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
  });
});
