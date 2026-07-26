import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail } from 'lucide-react';
import { collaborationInvitationApi } from '@/api/collaboration-invitation.api';
import { Badge } from '@components/ui/Badge';
import { Button } from '@components/ui/Button';
import { Card } from '@components/ui/Card';
import { EmptyState, Skeleton } from '@design-system/components';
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
    <section className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
      <p className="text-eyebrow">Collaborations</p>
      <h1 className="font-display text-3xl text-charcoal">My Invitations</h1>
      <p className="mt-1 text-sm text-stone">Pending invitations to join a collaboration.</p>

      <div className="mt-8">
        {isLoading ? (
          <div className="flex flex-col gap-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-24 w-full rounded-2xl" />
            ))}
          </div>
        ) : error ? (
          <p className="text-sm text-terracotta">{error}</p>
        ) : invitations.length === 0 ? (
          <EmptyState icon={Mail} title="No pending invitations" description="Invitations to join a collaboration will appear here." />
        ) : (
          <div className="flex flex-col gap-3">
            {invitations.map((invitation) => (
              <Card key={invitation.id} className="hover-lift flex items-center justify-between gap-4">
                <div>
                  <Link
                    to={ROUTES.COLLABORATION_DETAIL(invitation.collaborationId)}
                    className="font-display text-base text-charcoal transition-colors duration-150 hover:text-clay"
                  >
                    {invitation.collaborationTitle}
                  </Link>
                  <p className="mt-1 text-xs text-stone">
                    Invited as{' '}
                    <Badge tone="gold">
                      {invitation.customRoleLabel ?? COLLABORATION_ROLE_LABELS[invitation.role]}
                    </Badge>
                  </p>
                  {invitation.message && <p className="mt-1 text-sm text-stone">{invitation.message}</p>}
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
