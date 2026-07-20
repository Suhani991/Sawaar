import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { collaborationApi } from '@/api/collaboration.api';
import { useAuth } from '@hooks/useAuth';
import { Badge } from '@components/ui/Badge';
import { Button } from '@components/ui/Button';
import { Card } from '@components/ui/Card';
import { Spinner } from '@components/ui/Spinner';
import { KanbanBoard } from '@components/collaborations/KanbanBoard';
import { TeamPanel } from '@components/collaborations/TeamPanel';
import { InvitationPanel } from '@components/collaborations/InvitationPanel';
import { RecommendationsPanel } from '@components/collaborations/RecommendationsPanel';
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
    if (!id || !window.confirm('Leave this collaboration?')) return;
    setActionPending(true);
    try {
      await collaborationApi.leaveCollaboration(id);
      navigate(ROUTES.COLLABORATIONS_MY);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not leave the project.'));
      setActionPending(false);
    }
  }

  async function handleDelete(): Promise<void> {
    if (!id || !window.confirm('Delete this collaboration? This cannot be undone.')) return;
    setActionPending(true);
    try {
      await collaborationApi.deleteCollaboration(id);
      navigate(ROUTES.COLLABORATIONS_MY);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not delete the project.'));
      setActionPending(false);
    }
  }

  if (isLoading) {
    return (
      <section className="mx-auto max-w-4xl px-4 py-10">
        <Spinner label="Loading collaboration…" />
      </section>
    );
  }

  if (error && !collaboration) {
    return (
      <section className="mx-auto max-w-4xl px-4 py-10">
        <p className="text-sm text-red-400">{error}</p>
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
    <section className="mx-auto max-w-4xl px-4 py-10">
      <Card>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl text-ivory-50">{collaboration.title}</h1>
            <p className="mt-1 text-sm text-ivory-400">{collaboration.category}</p>
          </div>
          <Badge tone={STATUS_TONE[collaboration.status] ?? 'neutral'} className="capitalize">
            {collaboration.status}
          </Badge>
        </div>

        {collaboration.moodBoardUrl && (
          <img src={collaboration.moodBoardUrl} alt="Mood board" className="mt-4 max-h-64 w-full rounded-xl object-cover" />
        )}

        <p className="mt-4 whitespace-pre-line text-sm text-ivory-200">{collaboration.description}</p>

        {collaboration.requiredSkills.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {collaboration.requiredSkills.map((skill) => (
              <Badge key={skill} tone="gold">
                {skill}
              </Badge>
            ))}
          </div>
        )}

        <p className="mt-3 text-xs text-ivory-500">
          {collaboration.membersCount}/{collaboration.maxTeamSize} members
        </p>

        {isMember && collaboration.status === 'active' && (
          <div className="mt-4 flex flex-wrap gap-2 border-t border-obsidian-600/60 pt-4">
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
              <Button variant="secondary" onClick={handleLeave} isLoading={actionPending}>
                Leave
              </Button>
            )}
            {collaboration.myRole === 'owner' && (
              <Button variant="danger" onClick={handleDelete} isLoading={actionPending}>
                Delete Project
              </Button>
            )}
          </div>
        )}
      </Card>

      <div className="mt-6 flex flex-wrap gap-2 border-b border-obsidian-600/60 pb-3">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={
              tab === t.key
                ? 'rounded-full bg-gold-500/15 px-3 py-1.5 text-sm font-medium text-gold-300 ring-1 ring-inset ring-gold-500/30'
                : 'rounded-full px-3 py-1.5 text-sm text-ivory-300 hover:text-gold-300'
            }
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {tab === 'overview' && (
          <div className="text-sm text-ivory-400">
            {collaboration.expectedDeliverables.length > 0 && (
              <>
                <h3 className="text-xs font-medium uppercase tracking-wide text-ivory-500">Expected Deliverables</h3>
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
    </section>
  );
}
