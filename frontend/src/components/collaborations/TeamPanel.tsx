import { useEffect, useState } from 'react';
import { collaborationApi } from '@/api/collaboration.api';
import { Badge } from '@components/ui/Badge';
import { Spinner } from '@components/ui/Spinner';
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

  useEffect(() => {
    collaborationApi
      .listMembers(collaborationId)
      .then(setMembers)
      .catch((err: unknown) => setError(getApiErrorMessage(err, 'Could not load the team.')))
      .finally(() => setIsLoading(false));
  }, [collaborationId]);

  async function handleRemove(memberId: string): Promise<void> {
    if (!window.confirm('Remove this member from the project?')) return;
    setRemovingId(memberId);
    try {
      await collaborationApi.removeMember(collaborationId, memberId);
      setMembers((current) => current.filter((member) => member.id !== memberId));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not remove this member.'));
    } finally {
      setRemovingId(null);
    }
  }

  if (isLoading) {
    return <Spinner label="Loading team…" />;
  }

  return (
    <div>
      {error && <p className="mb-3 text-sm text-red-400">{error}</p>}
      <ul className="flex flex-col gap-2">
        {members.map((member) => (
          <li key={member.id} className="flex items-center justify-between rounded-lg bg-obsidian-800/50 px-3 py-2">
            <div>
              <span className="text-sm text-ivory-100">{member.designer.displayName}</span>
              <span className="ml-2 text-xs text-ivory-500">@{member.designer.username}</span>
            </div>
            <div className="flex items-center gap-2">
              <Badge tone="gold">{member.customRoleLabel ?? COLLABORATION_ROLE_LABELS[member.role]}</Badge>
              {canManage && member.role !== 'owner' && member.designer.userId !== currentUserId && (
                <button
                  type="button"
                  onClick={() => handleRemove(member.id)}
                  disabled={removingId === member.id}
                  className="text-xs text-ivory-500 hover:text-red-400"
                >
                  Remove
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
