import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { collaborationApi } from '@/api/collaboration.api';
import { Badge } from '@components/ui/Badge';
import { Button } from '@components/ui/Button';
import { Card } from '@components/ui/Card';
import { Spinner } from '@components/ui/Spinner';
import { ROUTES } from '@constants/routes.constants';
import { getApiErrorMessage } from '@utils/apiError';
import { COLLABORATION_ROLE_LABELS, type Collaboration } from '@/types/collaboration.types';

const STATUS_TONE: Record<string, 'gold' | 'neutral' | 'success' | 'danger'> = {
  active: 'success',
  completed: 'gold',
  archived: 'danger',
};

export function MyCollaborationsPage() {
  const [collaborations, setCollaborations] = useState<Collaboration[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    collaborationApi
      .listMyCollaborations()
      .then((result) => setCollaborations(result.items))
      .catch((err: unknown) => setError(getApiErrorMessage(err, 'Could not load your collaborations.')))
      .finally(() => setIsLoading(false));
  }, []);

  return (
    <section className="mx-auto max-w-4xl px-4 py-10">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="font-display text-2xl font-semibold text-gold-400">My Collaborations</h1>
        <div className="flex gap-2">
          <Link to={ROUTES.MY_INVITATIONS}>
            <Button variant="secondary">My Invitations</Button>
          </Link>
          <Link to={ROUTES.COLLABORATION_NEW}>
            <Button>New Collaboration</Button>
          </Link>
        </div>
      </div>

      {isLoading ? (
        <Spinner label="Loading your collaborations…" />
      ) : error ? (
        <p className="text-sm text-red-400">{error}</p>
      ) : collaborations.length === 0 ? (
        <p className="text-sm text-ivory-500">You're not part of any collaborations yet.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {collaborations.map((collaboration) => (
            <Card key={collaboration.id} className="flex items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <Link
                    to={ROUTES.COLLABORATION_DETAIL(collaboration.id)}
                    className="font-display text-lg text-ivory-50 hover:text-gold-300"
                  >
                    {collaboration.title}
                  </Link>
                  <Badge tone={STATUS_TONE[collaboration.status] ?? 'neutral'} className="capitalize">
                    {collaboration.status}
                  </Badge>
                  {collaboration.myRole && <Badge tone="gold">{COLLABORATION_ROLE_LABELS[collaboration.myRole]}</Badge>}
                </div>
                <p className="mt-1 text-xs text-ivory-500">
                  {collaboration.category} · {collaboration.membersCount}/{collaboration.maxTeamSize} members
                </p>
              </div>
              <Link to={ROUTES.COLLABORATION_DETAIL(collaboration.id)}>
                <Button variant="secondary">Open</Button>
              </Link>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}
