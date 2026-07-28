import { useEffect, useState } from 'react';
import { collaborationRecommendationApi } from '@/api/collaboration-recommendation.api';
import { Badge } from '@components/ui/Badge';
import { Card } from '@components/ui/Card';
import { EmptyState, Skeleton } from '@design-system/components';
import { getApiErrorMessage } from '@utils/apiError';
import type { RecommendedCollaborator } from '@/types/collaboration-recommendation.types';

interface RecommendationsPanelProps {
  collaborationId: string;
}

export function RecommendationsPanel({ collaborationId }: RecommendationsPanelProps) {
  const [recommendations, setRecommendations] = useState<RecommendedCollaborator[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    collaborationRecommendationApi
      .getRecommendedCollaborators(collaborationId)
      .then(setRecommendations)
      .catch((err: unknown) => setError(getApiErrorMessage(err, 'Could not load recommendations.')))
      .finally(() => setIsLoading(false));
  }, [collaborationId]);

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {[0, 1].map((i) => (
          <Skeleton key={i} className="h-40 w-full rounded-2xl" />
        ))}
      </div>
    );
  }

  if (error) {
    return <p className="text-sm text-terracotta">{error}</p>;
  }

  if (recommendations.length === 0) {
    return (
      <EmptyState
        title="No recommended collaborators yet"
        description="Add required skills to this project to get matches."
        className="py-12"
      />
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {recommendations.map((entry) => (
        <Card key={entry.designer.userId} className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="font-display text-base text-charcoal">{entry.designer.displayName}</span>
            <Badge tone="gold">{entry.score}/100</Badge>
          </div>
          {entry.designer.headline && <p className="text-xs text-stone">{entry.designer.headline}</p>}

          <div className="flex flex-wrap gap-1.5">
            {entry.matchedSkills.map((skill) => (
              <Badge key={`matched-${skill}`} tone="success">
                {skill}
              </Badge>
            ))}
            {entry.missingSkills.map((skill) => (
              <Badge key={`missing-${skill}`} tone="danger">
                {skill}
              </Badge>
            ))}
          </div>

          <ul className="mt-1 text-xs text-stone">
            {entry.reasons.map((reason) => (
              <li key={reason}>• {reason}</li>
            ))}
          </ul>
        </Card>
      ))}
    </div>
  );
}
