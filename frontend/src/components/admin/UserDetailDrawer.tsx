import { useEffect, useState } from 'react';
import { Badge, Drawer, Skeleton } from '@design-system/components';
import { adminApi } from '@/api/admin.api';
import { getApiErrorMessage } from '@utils/apiError';
import type { AdminUserActivity } from '@/types/admin.types';

interface UserDetailDrawerProps {
  userId: string | null;
  onClose: () => void;
}

/** The brief's "user detail drawer" — Drawer's first real content usage anywhere in the app, backed by the already-built-but-never-called getUserActivity endpoint. */
export function UserDetailDrawer({ userId, onClose }: UserDetailDrawerProps) {
  const [activity, setActivity] = useState<AdminUserActivity | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) {
      setActivity(null);
      return;
    }
    setIsLoading(true);
    setError(null);
    adminApi
      .getUserActivity(userId)
      .then(setActivity)
      .catch((err: unknown) => setError(getApiErrorMessage(err, 'Could not load user activity.')))
      .finally(() => setIsLoading(false));
  }, [userId]);

  return (
    <Drawer isOpen={!!userId} onClose={onClose} title="User Details" side="right">
      {isLoading ? (
        <div className="flex flex-col gap-3">
          <Skeleton className="h-6 w-2/3" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-32 w-full rounded-xl" />
        </div>
      ) : error ? (
        <p className="text-sm text-terracotta">{error}</p>
      ) : activity ? (
        <div className="flex flex-col gap-5">
          <div>
            <p className="font-display text-xl text-charcoal">{activity.name}</p>
            <p className="text-sm text-stone">
              @{activity.username} · {activity.email}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Badge tone="neutral" className="capitalize">
              {activity.role.replace('_', ' ')}
            </Badge>
            <Badge tone={activity.isSuspended ? 'danger' : 'success'}>
              {activity.isSuspended ? 'Suspended' : 'Active'}
            </Badge>
            <Badge tone={activity.isVerified ? 'success' : 'neutral'}>
              {activity.isVerified ? 'Verified' : 'Unverified'}
            </Badge>
          </div>

          {activity.suspendedReason && (
            <p className="text-sm text-stone">Suspended reason: {activity.suspendedReason}</p>
          )}

          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-xs text-stone">Last login</p>
              <p className="text-charcoal">
                {activity.lastLoginAt ? new Date(activity.lastLoginAt).toLocaleString() : 'Never'}
              </p>
            </div>
            <div>
              <p className="text-xs text-stone">Joined</p>
              <p className="text-charcoal">{new Date(activity.createdAt).toLocaleDateString()}</p>
            </div>
          </div>

          <div>
            <h3 className="font-display text-base text-charcoal">Moderation History</h3>
            {activity.moderationHistory.length === 0 ? (
              <p className="mt-2 text-sm text-stone">No moderation actions on this account.</p>
            ) : (
              <ul className="mt-3 flex flex-col divide-y divide-beige">
                {activity.moderationHistory.map((entry, index) => (
                  <li key={index} className="py-2 first:pt-0 last:pb-0">
                    <p className="text-sm capitalize text-charcoal">{entry.action.replace(/_/g, ' ')}</p>
                    {entry.note && <p className="text-xs text-stone">{entry.note}</p>}
                    <p className="text-xs text-stone">{new Date(entry.createdAt).toLocaleString()}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      ) : null}
    </Drawer>
  );
}
