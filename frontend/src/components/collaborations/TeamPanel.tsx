import { useEffect, useState } from 'react';
import { collaborationApi } from '@/api/collaboration.api';
import { Badge } from '@components/ui/Badge';
import { Spinner } from '@components/ui/Spinner';
import { Dialog } from '@design-system/components';
import { getApiErrorMessage } from '@utils/apiError';
import { COLLABORATION_ROLE_LABELS, type CollaborationMember } from '@/types/collaboration.types';

interface TeamPanelProps {
  collaborationId: string;
  canManage: boolean;
  currentUserId?: string;
}

export function TeamPanel({ collaborationId, canManage, currentUserId }: TeamPanelProps) {
  const [members, setMembers] = useState<CollaborationMember[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [confirmMemberId, setConfirmMemberId] = useState<string | null>(null);

  useEffect(() => {
    collaborationApi
      .listMembers(collaborationId)
      .then(setMembers)
      .catch((err: unknown) => setError(getApiErrorMessage(err, 'Could not load the team.')))
      .finally(() => setIsLoading(false));
  }, [collaborationId]);

  async function handleRemove(memberId: string): Promise<void> {
    setRemovingId(memberId);
    try {
      await collaborationApi.removeMember(collaborationId, memberId);
      setMembers((current) => current.filter((member) => member.id !== memberId));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not remove this member.'));
    } finally {
      setRemovingId(null);
      setConfirmMemberId(null);
    }
  }

  if (isLoading) {
    return <Spinner label="Loading team…" />;
  }

  return (
    <div>
      {error && <p className="mb-3 text-sm text-terracotta">{error}</p>}
      <ul className="flex flex-col gap-2">
        {members.map((member) => (
          <li key={member.id} className="flex items-center justify-between rounded-lg bg-linen/50 px-3 py-2">
            <div>
              <span className="text-sm text-charcoal">{member.designer.displayName}</span>
              <span className="ml-2 text-xs text-stone">@{member.designer.username}</span>
            </div>
            <div className="flex items-center gap-2">
              <Badge tone="gold">{member.customRoleLabel ?? COLLABORATION_ROLE_LABELS[member.role]}</Badge>
              {canManage && member.role !== 'owner' && member.designer.userId !== currentUserId && (
                <button
                  type="button"
                  onClick={() => setConfirmMemberId(member.id)}
                  disabled={removingId === member.id}
                  className="text-xs text-stone hover:text-terracotta"
                >
                  Remove
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>

      <Dialog
        isOpen={confirmMemberId !== null}
        onClose={() => setConfirmMemberId(null)}
        onConfirm={() => confirmMemberId && handleRemove(confirmMemberId)}
        title="Remove this member from the project?"
        confirmLabel="Remove"
        tone="danger"
        isConfirming={removingId !== null}
      />
    </div>
  );
}
