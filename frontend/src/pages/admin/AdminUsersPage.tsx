import { useEffect, useState } from 'react';
import { Eye, ListChecks, ShieldCheck, ShieldOff, UserCheck, X } from 'lucide-react';
import { useAuth } from '@hooks/useAuth';
import { Card } from '@components/ui/Card';
import { Badge } from '@components/ui/Badge';
import { Button } from '@components/ui/Button';
import { Input } from '@components/ui/Input';
import { Select } from '@components/ui/Select';
import { ConfirmActionModal } from '@components/admin/ConfirmActionModal';
import { UserDetailDrawer } from '@components/admin/UserDetailDrawer';
import { Avatar, Checkbox, EmptyState, Icon, Pagination, Skeleton, Table } from '@design-system/components';
import type { TableColumn } from '@design-system/components';
import { adminApi } from '@/api/admin.api';
import { getApiErrorMessage } from '@utils/apiError';
import type { AdminUser, AdminUserFilters } from '@/types/admin.types';
import type { UserRole } from '@/types/auth.types';

const ELEVATED_ROLES: UserRole[] = ['admin', 'super_admin'];

type PendingModal = { kind: 'suspend'; user: AdminUser } | { kind: 'delete'; user: AdminUser } | { kind: 'bulk-suspend' };

export function AdminUsersPage() {
  const { user: currentAdmin } = useAuth();
  const isSuperAdmin = currentAdmin?.role === 'super_admin';

  const [filters, setFilters] = useState<AdminUserFilters>({ page: 1, limit: 20 });
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [detailUserId, setDetailUserId] = useState<string | null>(null);

  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isBulkWorking, setIsBulkWorking] = useState(false);

  const [pendingModal, setPendingModal] = useState<PendingModal | null>(null);
  const [isSubmittingModal, setIsSubmittingModal] = useState(false);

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

  function toggleSelect(id: string): void {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function exitSelectMode(): void {
    setSelectMode(false);
    setSelectedIds(new Set());
  }

  async function bulkVerify(): Promise<void> {
    setIsBulkWorking(true);
    try {
      await Promise.all([...selectedIds].map((id) => adminApi.setUserVerified(id, true)));
      load();
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, 'Action failed.'));
    } finally {
      setIsBulkWorking(false);
      exitSelectMode();
    }
  }

  async function handleModalConfirm(note: string | undefined): Promise<void> {
    if (!pendingModal) return;
    setIsSubmittingModal(true);
    try {
      if (pendingModal.kind === 'suspend') {
        await adminApi.suspendUser(pendingModal.user.id, note);
      } else if (pendingModal.kind === 'delete') {
        await adminApi.deleteUser(pendingModal.user.id);
      } else {
        await Promise.all([...selectedIds].map((id) => adminApi.suspendUser(id, note)));
        exitSelectMode();
      }
      setPendingModal(null);
      load();
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, 'Action failed.'));
    } finally {
      setIsSubmittingModal(false);
    }
  }

  const columns: TableColumn<AdminUser>[] = [
    ...(selectMode
      ? [
          {
            key: 'select',
            header: '',
            render: (row: AdminUser) => (
              <Checkbox
                checked={selectedIds.has(row.id)}
                onChange={() => toggleSelect(row.id)}
                aria-label={`Select ${row.username}`}
              />
            ),
            className: 'w-10',
          },
        ]
      : []),
    {
      key: 'user',
      header: 'User',
      render: (row) => (
        <button
          type="button"
          onClick={() => setDetailUserId(row.id)}
          className="flex items-center gap-3 text-left transition-colors duration-150 hover:text-clay"
        >
          <Avatar name={row.name} size="sm" />
          <span>
            <span className="block text-charcoal">{row.name}</span>
            <span className="block text-xs text-stone">
              @{row.username} · {row.email}
            </span>
          </span>
        </button>
      ),
    },
    {
      key: 'role',
      header: 'Role',
      render: (row) => <span className="capitalize">{row.role.replace('_', ' ')}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <Badge tone={row.isSuspended ? 'danger' : 'success'}>{row.isSuspended ? 'Suspended' : 'Active'}</Badge>
      ),
    },
    {
      key: 'verified',
      header: 'Verified',
      render: (row) => (
        <Badge tone={row.isVerified ? 'success' : 'neutral'}>{row.isVerified ? 'Verified' : 'Unverified'}</Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => {
        const canManage = isSuperAdmin || !ELEVATED_ROLES.includes(row.role);
        const isPending = pendingId === row.id;
        if (!canManage) return null;
        return (
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => setDetailUserId(row.id)}
              aria-label={`View ${row.username}`}
              className="rounded-md p-1.5 text-stone transition-colors duration-150 hover:text-clay"
            >
              <Icon icon={Eye} size="xs" />
            </button>
            {row.isSuspended ? (
              <Button
                variant="secondary"
                isLoading={isPending}
                onClick={() => withPending(row.id, () => adminApi.reactivateUser(row.id).then(() => undefined))}
              >
                Reactivate
              </Button>
            ) : (
              <Button variant="secondary" isLoading={isPending} onClick={() => setPendingModal({ kind: 'suspend', user: row })}>
                Suspend
              </Button>
            )}
            <Button
              variant="ghost"
              isLoading={isPending}
              onClick={() => withPending(row.id, () => adminApi.setUserVerified(row.id, !row.isVerified).then(() => undefined))}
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
              <Button variant="danger" isLoading={isPending} onClick={() => setPendingModal({ kind: 'delete', user: row })}>
                Delete
              </Button>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-eyebrow">Operations</p>
        <h1 className="font-display text-3xl text-charcoal">User Management</h1>
      </div>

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

          <button
            type="button"
            onClick={() => (selectMode ? exitSelectMode() : setSelectMode(true))}
            className={`ml-auto flex items-center gap-1.5 self-center text-sm transition-colors duration-150 ${
              selectMode ? 'text-clay' : 'text-stone hover:text-clay'
            }`}
          >
            <Icon icon={ListChecks} size="sm" /> {selectMode ? 'Cancel' : 'Select'}
          </button>
        </div>
      </Card>

      {selectMode && (
        <div className="surface flex items-center justify-between rounded-xl px-4 py-2.5">
          <span className="text-sm text-stone">{selectedIds.size} selected</span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={selectedIds.size === 0 || isBulkWorking}
              onClick={() => void bulkVerify()}
              className="flex items-center gap-1.5 text-sm text-stone transition-colors duration-150 hover:text-clay disabled:opacity-40"
            >
              <Icon icon={UserCheck} size="xs" /> Verify
            </button>
            <button
              type="button"
              disabled={selectedIds.size === 0 || isBulkWorking}
              onClick={() => setPendingModal({ kind: 'bulk-suspend' })}
              className="flex items-center gap-1.5 text-sm text-stone transition-colors duration-150 hover:text-terracotta disabled:opacity-40"
            >
              <Icon icon={ShieldOff} size="xs" /> Suspend
            </button>
            <button
              type="button"
              onClick={exitSelectMode}
              aria-label="Exit select mode"
              className="text-stone transition-colors duration-150 hover:text-charcoal"
            >
              <Icon icon={X} size="xs" />
            </button>
          </div>
        </div>
      )}

      {error && <p className="text-sm text-terracotta">{error}</p>}

      {isLoading ? (
        <div className="flex flex-col gap-3">
          {[0, 1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-14 w-full rounded-xl" />
          ))}
        </div>
      ) : users.length === 0 ? (
        <EmptyState icon={ShieldCheck} title="No users found" description="No users match these filters." className="py-16" />
      ) : (
        <>
          <Table columns={columns} rows={users} rowKey={(row) => row.id} />
          <Pagination
            page={filters.page ?? 1}
            totalPages={totalPages}
            onPageChange={(page) => setFilters((f) => ({ ...f, page }))}
          />
        </>
      )}

      <UserDetailDrawer userId={detailUserId} onClose={() => setDetailUserId(null)} />

      <ConfirmActionModal
        isOpen={pendingModal?.kind === 'suspend'}
        onClose={() => setPendingModal(null)}
        title={pendingModal?.kind === 'suspend' ? `Suspend ${pendingModal.user.username}?` : ''}
        description="They'll be signed out and blocked from logging back in until reactivated."
        noteLabel="Reason (optional)"
        notePlaceholder="Why is this account being suspended?"
        confirmLabel="Suspend"
        confirmVariant="danger"
        isSubmitting={isSubmittingModal}
        onConfirm={handleModalConfirm}
      />

      <ConfirmActionModal
        isOpen={pendingModal?.kind === 'delete'}
        onClose={() => setPendingModal(null)}
        title={pendingModal?.kind === 'delete' ? `Delete ${pendingModal.user.username}?` : ''}
        description="This permanently deletes the account. This cannot be undone."
        confirmLabel="Delete"
        confirmVariant="danger"
        isSubmitting={isSubmittingModal}
        onConfirm={handleModalConfirm}
      />

      <ConfirmActionModal
        isOpen={pendingModal?.kind === 'bulk-suspend'}
        onClose={() => setPendingModal(null)}
        title={`Suspend ${selectedIds.size} user(s)?`}
        description="They'll be signed out and blocked from logging back in until reactivated."
        noteLabel="Reason (optional)"
        notePlaceholder="Why are these accounts being suspended?"
        confirmLabel="Suspend"
        confirmVariant="danger"
        isSubmitting={isSubmittingModal}
        onConfirm={handleModalConfirm}
      />
    </div>
  );
}
