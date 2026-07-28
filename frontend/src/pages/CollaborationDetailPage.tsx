import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { collaborationApi } from '@/api/collaboration.api';
import { useAuth } from '@hooks/useAuth';
import { Badge } from '@components/ui/Badge';
import { Button } from '@components/ui/Button';
import { Card } from '@components/ui/Card';
import { KanbanBoard } from '@components/collaborations/KanbanBoard';
import { TeamPanel } from '@components/collaborations/TeamPanel';
import { InvitationPanel } from '@components/collaborations/InvitationPanel';
import { RecommendationsPanel } from '@components/collaborations/RecommendationsPanel';
import { Dialog, Skeleton } from '@design-system/components';
import { GridLayout } from '@design-system/layouts';
import { ROUTES } from '@constants/routes.constants';
import { getApiErrorMessage } from '@utils/apiError';
import type { Collaboration } from '@/types/collaboration.types';

type Tab = 'overview' | 'team' | 'tasks' | 'invitations' | 'recommendations';

const STATUS_TONE: Record<string, 'gold' | 'neutral' | 'success' | 'danger'> = {
  active: 'success',
  completed: 'gold',
  archived: 'danger',
};

export function CollaborationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [collaboration, setCollaboration] = useState<Collaboration | null>(null);
  const [tab, setTab] = useState<Tab>('overview');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionPending, setActionPending] = useState(false);
  const [confirmAction, setConfirmAction] = useState<'leave' | 'delete' | null>(null);

  useEffect(() => {
    if (!id) return;
    collaborationApi
      .getCollaboration(id)
      .then(setCollaboration)
      .catch((err: unknown) => setError(getApiErrorMessage(err, 'Could not load this collaboration.')))
      .finally(() => setIsLoading(false));
  }, [id]);

  const canManage = collaboration?.myRole === 'owner' || collaboration?.myRole === 'co_owner';
  const isMember = collaboration?.myRole !== null && collaboration?.myRole !== undefined;

  async function handleComplete(): Promise<void> {
    if (!id) return;
    setActionPending(true);
    try {
      setCollaboration(await collaborationApi.completeCollaboration(id));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not complete the project.'));
    } finally {
      setActionPending(false);
    }
  }

  async function handleArchive(): Promise<void> {
    if (!id) return;
    setActionPending(true);
    try {
      setCollaboration(await collaborationApi.archiveCollaboration(id));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not archive the project.'));
    } finally {
      setActionPending(false);
    }
  }

  async function handleLeave(): Promise<void> {
    if (!id) return;
    setActionPending(true);
    try {
      await collaborationApi.leaveCollaboration(id);
      navigate(ROUTES.COLLABORATIONS_MY);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not leave the project.'));
      setActionPending(false);
    } finally {
      setConfirmAction(null);
    }
  }

  async function handleDelete(): Promise<void> {
    if (!id) return;
    setActionPending(true);
    try {
      await collaborationApi.deleteCollaboration(id);
      navigate(ROUTES.COLLABORATIONS_MY);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not delete the project.'));
      setActionPending(false);
    } finally {
      setConfirmAction(null);
    }
  }

  if (isLoading) {
    return (
      <section className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
        <div className="flex flex-col gap-6">
          <Skeleton className="h-48 w-full rounded-2xl" />
          <GridLayout columns={3}>
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full rounded-full" />
            ))}
          </GridLayout>
        </div>
      </section>
    );
  }

  if (error && !collaboration) {
    return (
      <section className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
        <p className="text-sm text-terracotta">{error}</p>
      </section>
    );
  }

  if (!collaboration) return null;

  const tabs: Array<{ key: Tab; label: string }> = [
    { key: 'overview', label: 'Overview' },
    { key: 'team', label: 'Team' },
    ...(isMember ? [{ key: 'tasks' as Tab, label: 'Tasks' }] : []),
    ...(canManage ? [{ key: 'invitations' as Tab, label: 'Invitations' }] : []),
    ...(canManage ? [{ key: 'recommendations' as Tab, label: 'Recommended Collaborators' }] : []),
  ];

  return (
    <section className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <p className="text-eyebrow">Collaborations</p>
      <Card className="mt-2">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl text-charcoal">{collaboration.title}</h1>
            <p className="mt-1 text-sm text-stone">{collaboration.category}</p>
          </div>
          <Badge tone={STATUS_TONE[collaboration.status] ?? 'neutral'} className="capitalize">
            {collaboration.status}
          </Badge>
        </div>

        {collaboration.moodBoardUrl && (
          <img src={collaboration.moodBoardUrl} alt="Mood board" className="mt-4 max-h-64 w-full rounded-xl object-cover" />
        )}

        <p className="mt-4 whitespace-pre-line text-sm text-charcoal">{collaboration.description}</p>

        {collaboration.requiredSkills.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {collaboration.requiredSkills.map((skill, i) => (
              <Badge key={`${skill}-${i}`} tone="gold">
                {skill}
              </Badge>
            ))}
          </div>
        )}

        <p className="mt-3 text-xs text-stone">
          {collaboration.membersCount}/{collaboration.maxTeamSize} members
        </p>

        {isMember && collaboration.status === 'active' && (
          <div className="mt-4 flex flex-wrap gap-2 border-t border-beige/60 pt-4">
            {canManage && (
              <>
                <Button variant="secondary" onClick={handleComplete} isLoading={actionPending}>
                  Mark Completed
                </Button>
                <Button variant="secondary" onClick={handleArchive} isLoading={actionPending}>
                  Archive
                </Button>
              </>
            )}
            {collaboration.myRole !== 'owner' && (
              <Button variant="secondary" onClick={() => setConfirmAction('leave')} isLoading={actionPending}>
                Leave
              </Button>
            )}
            {collaboration.myRole === 'owner' && (
              <Button variant="danger" onClick={() => setConfirmAction('delete')} isLoading={actionPending}>
                Delete Project
              </Button>
            )}
          </div>
        )}
      </Card>

      <div className="mt-6 flex flex-wrap gap-2 border-b border-beige/60 pb-3">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={
              tab === t.key
                ? 'rounded-full bg-rose-400/15 px-3 py-1.5 text-sm font-medium text-clay ring-1 ring-inset ring-clay/30'
                : 'rounded-full px-3 py-1.5 text-sm text-stone hover:text-clay'
            }
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {tab === 'overview' && (
          <div className="text-sm text-stone">
            {collaboration.expectedDeliverables.length > 0 && (
              <>
                <h2 className="text-xs font-medium uppercase tracking-wide text-stone">Expected Deliverables</h2>
                <ul className="mt-2 list-inside list-disc">
                  {collaboration.expectedDeliverables.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </>
            )}
          </div>
        )}
        {tab === 'team' && <TeamPanel collaborationId={collaboration.id} canManage={!!canManage} currentUserId={user?.id} />}
        {tab === 'tasks' && isMember && <KanbanBoard collaborationId={collaboration.id} />}
        {tab === 'invitations' && canManage && <InvitationPanel collaborationId={collaboration.id} canManage={canManage} />}
        {tab === 'recommendations' && canManage && <RecommendationsPanel collaborationId={collaboration.id} />}
      </div>

      <Dialog
        isOpen={confirmAction === 'leave'}
        onClose={() => setConfirmAction(null)}
        onConfirm={handleLeave}
        title="Leave this collaboration?"
        confirmLabel="Leave"
        tone="danger"
        isConfirming={actionPending}
      />
      <Dialog
        isOpen={confirmAction === 'delete'}
        onClose={() => setConfirmAction(null)}
        onConfirm={handleDelete}
        title="Delete this collaboration?"
        description="This cannot be undone."
        confirmLabel="Delete"
        tone="danger"
        isConfirming={actionPending}
      />
    </section>
  );
}
