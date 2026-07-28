import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { collaborationApi } from '@/api/collaboration.api';
import { Badge } from '@components/ui/Badge';
import { Button } from '@components/ui/Button';
import { Card } from '@components/ui/Card';
import { EmptyState, Skeleton } from '@design-system/components';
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
    <section className="mx-auto max-w-4xl px-4 py-8 sm:py-10">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <p className="text-eyebrow">Collaborations</p>
          <h1 className="font-display text-3xl text-charcoal">My Collaborations</h1>
        </div>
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
        <div className="flex flex-col gap-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-20 w-full rounded-2xl" />
          ))}
        </div>
      ) : error ? (
        <p className="text-sm text-terracotta">{error}</p>
      ) : collaborations.length === 0 ? (
        <EmptyState title="No collaborations yet" description="You're not part of any collaborations yet." className="py-16" />
      ) : (
        <div className="flex flex-col gap-3">
          {collaborations.map((collaboration) => (
            <Card key={collaboration.id} className="flex items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <Link
                    to={ROUTES.COLLABORATION_DETAIL(collaboration.id)}
                    className="font-display text-lg text-charcoal hover:text-clay"
                  >
                    {collaboration.title}
                  </Link>
                  <Badge tone={STATUS_TONE[collaboration.status] ?? 'neutral'} className="capitalize">
                    {collaboration.status}
                  </Badge>
                  {collaboration.myRole && <Badge tone="gold">{COLLABORATION_ROLE_LABELS[collaboration.myRole]}</Badge>}
                </div>
                <p className="mt-1 text-xs text-stone">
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
