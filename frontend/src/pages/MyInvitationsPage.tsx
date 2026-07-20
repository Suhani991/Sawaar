import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { collaborationInvitationApi } from '@/api/collaboration-invitation.api';
import { Badge } from '@components/ui/Badge';
import { Button } from '@components/ui/Button';
import { Card } from '@components/ui/Card';
import { Spinner } from '@components/ui/Spinner';
import { ROUTES } from '@constants/routes.constants';
import { getApiErrorMessage } from '@utils/apiError';
import { COLLABORATION_ROLE_LABELS } from '@/types/collaboration.types';
import type { Invitation } from '@/types/collaboration-invitation.types';

export function MyInvitationsPage() {
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);

  useEffect(() => {
    collaborationInvitationApi
      .listMyInvitations({ status: 'pending' })
      .then((result) => setInvitations(result.items))
      .catch((err: unknown) => setError(getApiErrorMessage(err, 'Could not load your invitations.')))
      .finally(() => setIsLoading(false));
  }, []);

  async function handleAccept(invitationId: string): Promise<void> {
    setPendingId(invitationId);
    try {
      await collaborationInvitationApi.acceptInvitation(invitationId);
      setInvitations((current) => current.filter((invitation) => invitation.id !== invitationId));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not accept the invitation.'));
    } finally {
      setPendingId(null);
    }
  }

  async function handleReject(invitationId: string): Promise<void> {
    setPendingId(invitationId);
    try {
      await collaborationInvitationApi.rejectInvitation(invitationId);
      setInvitations((current) => current.filter((invitation) => invitation.id !== invitationId));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not reject the invitation.'));
    } finally {
      setPendingId(null);
    }
  }

  return (
    <section className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="font-display text-2xl font-semibold text-gold-400">My Invitations</h1>
      <p className="mt-1 text-sm text-ivory-400">Pending invitations to join a collaboration.</p>

      <div className="mt-6">
        {isLoading ? (
          <Spinner label="Loading invitations…" />
        ) : error ? (
          <p className="text-sm text-red-400">{error}</p>
        ) : invitations.length === 0 ? (
          <p className="text-sm text-ivory-500">No pending invitations.</p>
        ) : (
          <div className="flex flex-col gap-3">
            {invitations.map((invitation) => (
              <Card key={invitation.id} className="flex items-center justify-between gap-4">
                <div>
                  <Link
                    to={ROUTES.COLLABORATION_DETAIL(invitation.collaborationId)}
                    className="font-display text-base text-ivory-50 hover:text-gold-300"
                  >
                    {invitation.collaborationTitle}
                  </Link>
                  <p className="mt-1 text-xs text-ivory-500">
                    Invited as{' '}
                    <Badge tone="gold">
                      {invitation.customRoleLabel ?? COLLABORATION_ROLE_LABELS[invitation.role]}
                    </Badge>
                  </p>
                  {invitation.message && <p className="mt-1 text-sm text-ivory-300">{invitation.message}</p>}
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="secondary"
                    isLoading={pendingId === invitation.id}
                    onClick={() => handleReject(invitation.id)}
                  >
                    Decline
                  </Button>
                  <Button isLoading={pendingId === invitation.id} onClick={() => handleAccept(invitation.id)}>
                    Accept
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
