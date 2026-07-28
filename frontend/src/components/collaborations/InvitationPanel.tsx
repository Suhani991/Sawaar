import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { collaborationInvitationApi } from '@/api/collaboration-invitation.api';
import { profileApi } from '@/api/profile.api';
import { Badge } from '@components/ui/Badge';
import { Button } from '@components/ui/Button';
import { Card } from '@components/ui/Card';
import { Input } from '@components/ui/Input';
import { Select } from '@components/ui/Select';
import { Avatar, EmptyState, Icon } from '@design-system/components';
import { getApiErrorMessage } from '@utils/apiError';
import { INVITABLE_ROLES, COLLABORATION_ROLE_LABELS, type CollaborationRole } from '@/types/collaboration.types';
import type { Invitation } from '@/types/collaboration-invitation.types';
import type { PublicProfile } from '@/types/profile.types';

const STATUS_TONE: Record<string, 'gold' | 'neutral' | 'success' | 'danger'> = {
  pending: 'gold',
  accepted: 'success',
  rejected: 'danger',
  withdrawn: 'neutral',
};

interface InvitationPanelProps {
  collaborationId: string;
  canManage: boolean;
}

export function InvitationPanel({ collaborationId, canManage }: InvitationPanelProps) {
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<PublicProfile[]>([]);
  const [selectedInviteeId, setSelectedInviteeId] = useState('');
  const [role, setRole] = useState<CollaborationRole>('designer');
  const [message, setMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!canManage) return;
    collaborationInvitationApi
      .listCollaborationInvitations(collaborationId)
      .then(setInvitations)
      .catch(() => {
        // Non-fatal — the send form still works even if the panel history fails to load.
      });
  }, [collaborationId, canManage]);

  useEffect(() => {
    if (!searchQuery.trim() || !canManage) {
      setSearchResults([]);
      return;
    }
    const timeout = setTimeout(() => {
      profileApi
        .searchProfiles({ q: searchQuery, limit: 5 })
        .then((result) => setSearchResults(result.items))
        .catch(() => setSearchResults([]));
    }, 300);
    return () => clearTimeout(timeout);
  }, [searchQuery, canManage]);

  async function handleSend(): Promise<void> {
    if (!selectedInviteeId) {
      setError('Search for and select a designer to invite.');
      return;
    }
    setIsSending(true);
    setError(null);
    try {
      const invitation = await collaborationInvitationApi.sendInvitation(collaborationId, {
        inviteeId: selectedInviteeId,
        role,
        message: message.trim() || undefined,
      });
      setInvitations((current) => [invitation, ...current]);
      setSelectedInviteeId('');
      setSearchQuery('');
      setMessage('');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not send the invitation.'));
    } finally {
      setIsSending(false);
    }
  }

  async function handleWithdraw(invitationId: string): Promise<void> {
    try {
      await collaborationInvitationApi.withdrawInvitation(invitationId);
      setInvitations((current) =>
        current.map((invitation) =>
          invitation.id === invitationId ? { ...invitation, status: 'withdrawn' } : invitation,
        ),
      );
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not withdraw the invitation.'));
    }
  }

  if (!canManage) {
    return <p className="text-sm text-stone">Only the project owner or a co-owner can manage invitations.</p>;
  }

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <h2 className="font-display text-base text-charcoal">Invite a Designer</h2>
        <div className="mt-3 flex flex-col gap-3">
          <Input
            placeholder="Search by name or username…"
            value={searchQuery}
            onChange={(event) => {
              setSearchQuery(event.target.value);
              setSelectedInviteeId('');
            }}
          />
          {searchResults.length > 0 && !selectedInviteeId && (
            <div className="flex flex-col gap-1 rounded-lg border border-beige/60 p-2">
              {searchResults.map((profile) => (
                <button
                  key={profile.userId}
                  type="button"
                  onClick={() => {
                    setSelectedInviteeId(profile.userId);
                    setSearchQuery(profile.displayName);
                  }}
                  className="flex items-center gap-2 rounded px-2 py-1 text-left text-sm text-charcoal transition-colors duration-150 hover:bg-sand"
                >
                  <Avatar src={profile.photoUrl} name={profile.displayName} size="sm" />
                  {profile.displayName} <span className="text-stone">@{profile.username}</span>
                </button>
              ))}
            </div>
          )}
          <Select name="role" label="Role" value={role} onChange={(event) => setRole(event.target.value as CollaborationRole)}>
            {INVITABLE_ROLES.map((r) => (
              <option key={r} value={r}>
                {COLLABORATION_ROLE_LABELS[r]}
              </option>
            ))}
          </Select>
          <Input placeholder="Optional message" value={message} onChange={(event) => setMessage(event.target.value)} />
          {error && <p className="text-sm text-terracotta">{error}</p>}
          <Button onClick={handleSend} isLoading={isSending} disabled={!selectedInviteeId}>
            Send Invitation
          </Button>
        </div>
      </Card>

      <div>
        <h2 className="font-display text-base text-charcoal">Invitations</h2>
        {invitations.length === 0 ? (
          <EmptyState title="No invitations sent yet" className="py-8" />
        ) : (
          <ul className="mt-2 flex flex-col gap-2">
            {invitations.map((invitation) => (
              <li key={invitation.id} className="flex items-center gap-3 rounded-lg bg-linen/50 px-3 py-2 text-sm">
                <Avatar src={invitation.invitee.photoUrl} name={invitation.invitee.displayName} size="sm" />
                <span className="flex-1 truncate text-charcoal">
                  {invitation.invitee.displayName} — {COLLABORATION_ROLE_LABELS[invitation.role]}
                </span>
                <div className="flex items-center gap-2">
                  <Badge tone={STATUS_TONE[invitation.status]}>{invitation.status}</Badge>
                  {invitation.status === 'pending' && (
                    <button
                      type="button"
                      onClick={() => handleWithdraw(invitation.id)}
                      aria-label="Withdraw invitation"
                      className="text-stone transition-colors duration-150 hover:text-terracotta"
                    >
                      <Icon icon={X} size="xs" />
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
