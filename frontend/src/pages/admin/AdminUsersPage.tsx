import { useEffect, useState } from 'react';
import { useAuth } from '@hooks/useAuth';
import { Card } from '@components/ui/Card';
import { Badge } from '@components/ui/Badge';
import { Button } from '@components/ui/Button';
import { Input } from '@components/ui/Input';
import { Select } from '@components/ui/Select';
import { Spinner } from '@components/ui/Spinner';
import { adminApi } from '@/api/admin.api';
import { getApiErrorMessage } from '@utils/apiError';
import type { AdminUser, AdminUserFilters } from '@/types/admin.types';
import type { UserRole } from '@/types/auth.types';

const ELEVATED_ROLES: UserRole[] = ['admin', 'super_admin'];

export function AdminUsersPage() {
  const { user: currentAdmin } = useAuth();
  const isSuperAdmin = currentAdmin?.role === 'super_admin';

  const [filters, setFilters] = useState<AdminUserFilters>({ page: 1, limit: 20 });
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);

  function load(): void {
    setIsLoading(true);
    adminApi
      .listUsers(filters)
      .then((result) => {
        setUsers(result.items);
        setTotalPages(result.totalPages);
      })
      .catch((err: unknown) => setError(getApiErrorMessage(err, 'Could not load users.')))
      .finally(() => setIsLoading(false));
  }

  useEffect(load, [filters]);

  async function withPending(id: string, action: () => Promise<void>): Promise<void> {
    setPendingId(id);
    try {
      await action();
      load();
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, 'Action failed.'));
    } finally {
      setPendingId(null);
    }
  }

  async function handleSuspend(target: AdminUser): Promise<void> {
    const reason = window.prompt(`Suspend ${target.username}? Optional reason:`);
    if (reason === null) return;
    await withPending(target.id, async () => {
      await adminApi.suspendUser(target.id, reason || undefined);
    });
  }

  async function handleDelete(target: AdminUser): Promise<void> {
    if (!window.confirm(`Permanently delete ${target.username}'s account? This cannot be undone.`)) return;
    await withPending(target.id, async () => {
      await adminApi.deleteUser(target.id);
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-2xl text-ivory-50">User Management</h1>

      <Card>
        <div className="flex flex-wrap items-end gap-3">
          <Input
            label="Search"
            placeholder="Name, username, or email"
            value={filters.q ?? ''}
            onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value || undefined, page: 1 }))}
          />
          <Select
            label="Role"
            value={filters.role ?? ''}
            onChange={(e) => setFilters((f) => ({ ...f, role: (e.target.value || undefined) as UserRole, page: 1 }))}
          >
            <option value="">All roles</option>
            <option value="designer">Designer</option>
            <option value="recruiter">Recruiter</option>
            <option value="admin">Admin</option>
            <option value="super_admin">Super Admin</option>
          </Select>
          <Select
            label="Status"
            value={filters.isSuspended === undefined ? '' : String(filters.isSuspended)}
            onChange={(e) =>
              setFilters((f) => ({
                ...f,
                isSuspended: e.target.value === '' ? undefined : e.target.value === 'true',
                page: 1,
              }))
            }
          >
            <option value="">All statuses</option>
            <option value="false">Active</option>
            <option value="true">Suspended</option>
          </Select>
        </div>
      </Card>

      {error && <p className="text-sm text-red-400">{error}</p>}

      {isLoading ? (
        <Spinner label="Loading users…" />
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="text-ivory-600">
                <th className="py-2 font-normal">User</th>
                <th className="py-2 font-normal">Role</th>
                <th className="py-2 font-normal">Status</th>
                <th className="py-2 font-normal">Verified</th>
                <th className="py-2 font-normal">Actions</th>
              </tr>
            </thead>
            <tbody className="text-ivory-200">
              {users.map((row) => {
                const canManage = isSuperAdmin || !ELEVATED_ROLES.includes(row.role);
                const isPending = pendingId === row.id;
                return (
                  <tr key={row.id} className="border-t border-obsidian-700">
                    <td className="py-2">
                      <p className="text-ivory-50">{row.name}</p>
                      <p className="text-xs text-ivory-600">
                        @{row.username} · {row.email}
                      </p>
                    </td>
                    <td className="py-2 capitalize">{row.role.replace('_', ' ')}</td>
                    <td className="py-2">
                      <Badge tone={row.isSuspended ? 'danger' : 'success'}>
                        {row.isSuspended ? 'Suspended' : 'Active'}
                      </Badge>
                    </td>
                    <td className="py-2">
                      <Badge tone={row.isVerified ? 'success' : 'neutral'}>
                        {row.isVerified ? 'Verified' : 'Unverified'}
                      </Badge>
                    </td>
                    <td className="py-2">
                      {canManage && (
                        <div className="flex flex-wrap gap-2">
                          {row.isSuspended ? (
                            <Button
                              variant="secondary"
                              isLoading={isPending}
                              onClick={() => withPending(row.id, () => adminApi.reactivateUser(row.id).then(() => undefined))}
                            >
                              Reactivate
                            </Button>
                          ) : (
                            <Button variant="secondary" isLoading={isPending} onClick={() => handleSuspend(row)}>
                              Suspend
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            isLoading={isPending}
                            onClick={() =>
                              withPending(row.id, () => adminApi.setUserVerified(row.id, !row.isVerified).then(() => undefined))
                            }
                          >
                            {row.isVerified ? 'Unverify' : 'Verify'}
                          </Button>
                          <Button
                            variant="ghost"
                            isLoading={isPending}
                            onClick={() => withPending(row.id, () => adminApi.resetUserPassword(row.id))}
                          >
                            Reset Password
                          </Button>
                          {isSuperAdmin && (
                            <Button variant="danger" isLoading={isPending} onClick={() => handleDelete(row)}>
                              Delete
                            </Button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
              {users.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-ivory-600">
                    No users match these filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          <div className="mt-4 flex items-center justify-between">
            <Button
              variant="secondary"
              disabled={(filters.page ?? 1) <= 1}
              onClick={() => setFilters((f) => ({ ...f, page: (f.page ?? 1) - 1 }))}
            >
              Previous
            </Button>
            <span className="text-xs text-ivory-600">
              Page {filters.page ?? 1} of {totalPages}
            </span>
            <Button
              variant="secondary"
              disabled={(filters.page ?? 1) >= totalPages}
              onClick={() => setFilters((f) => ({ ...f, page: (f.page ?? 1) + 1 }))}
            >
              Next
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
