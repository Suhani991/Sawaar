import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { collaborationApi } from '@/api/collaboration.api';
import { collaborationRecommendationApi } from '@/api/collaboration-recommendation.api';
import { useAuth } from '@hooks/useAuth';
import { Input } from '@components/ui/Input';
import { Select } from '@components/ui/Select';
import { Button } from '@components/ui/Button';
import { Badge } from '@components/ui/Badge';
import { EmptyState, Skeleton } from '@design-system/components';
import { CollaborationCard } from '@components/collaborations/CollaborationCard';
import { ROUTES } from '@constants/routes.constants';
import { getApiErrorMessage } from '@utils/apiError';
import type { Collaboration, ProjectType } from '@/types/collaboration.types';
import type { SkillSuggestion } from '@/types/collaboration-recommendation.types';

const PROJECT_TYPES: ProjectType[] = ['personal', 'commercial', 'competition', 'student', 'other'];

export function CollaborationsBoardPage() {
  const { isAuthenticated, user } = useAuth();
  const [collaborations, setCollaborations] = useState<Collaboration[]>([]);
  const [suggestedSkills, setSuggestedSkills] = useState<SkillSuggestion[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [q, setQ] = useState('');
  const [projectType, setProjectType] = useState<ProjectType | ''>('');
  const [sort, setSort] = useState<'newest' | 'popular'>('newest');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setIsLoading(true);
    setError(null);
    collaborationApi
      .listPublicCollaborations({ q: q || undefined, projectType: projectType || undefined, sort, page })
      .then((result) => {
        setCollaborations(result.items);
        setTotalPages(result.totalPages);
      })
      .catch((err: unknown) => setError(getApiErrorMessage(err, 'Could not load collaborations.')))
      .finally(() => setIsLoading(false));
  }, [page, q, projectType, sort]);

  useEffect(() => {
    collaborationRecommendationApi
      .getSuggestedSkills()
      .then(setSuggestedSkills)
      .catch(() => {
        // Suggested skills is a nice-to-have panel — a failure here shouldn't block the board.
      });
  }, []);

  return (
    <section className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <p className="text-eyebrow">Collaborations</p>
          <h1 className="font-display text-3xl text-charcoal">Peers & Collaboration Hub</h1>
          <p className="mt-1 text-sm text-stone">Find collaborators, join projects, build together.</p>
        </div>
        {isAuthenticated && user?.role === 'designer' && (
          <div className="flex gap-2">
            <Link to={ROUTES.COLLABORATIONS_MY}>
              <Button variant="secondary">My Projects</Button>
            </Link>
            <Link to={ROUTES.COLLABORATION_NEW}>
              <Button>New Collaboration</Button>
            </Link>
          </div>
        )}
      </div>

      {suggestedSkills.length > 0 && (
        <div className="mb-6 flex flex-wrap items-center gap-2">
          <span className="text-xs uppercase tracking-wide text-stone">Trending skills:</span>
          {suggestedSkills.slice(0, 8).map((entry) => (
            <Badge key={entry.skill} tone="gold">
              {entry.skill}
            </Badge>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
        <Input
          placeholder="Search collaborations…"
          value={q}
          onChange={(event) => {
            setPage(1);
            setQ(event.target.value);
          }}
          className="sm:col-span-2"
        />
        <Select
          value={projectType}
          onChange={(event) => {
            setPage(1);
            setProjectType(event.target.value as ProjectType | '');
          }}
        >
          <option value="">All project types</option>
          {PROJECT_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </Select>
        <Select
          value={sort}
          onChange={(event) => {
            setPage(1);
            setSort(event.target.value as 'newest' | 'popular');
          }}
        >
          <option value="newest">Newest</option>
          <option value="popular">Most Popular</option>
        </Select>
      </div>

      <div className="mt-6">
        {isLoading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-40 w-full rounded-2xl" />
            ))}
          </div>
        ) : error ? (
          <p className="text-sm text-terracotta">{error}</p>
        ) : collaborations.length === 0 ? (
          <EmptyState title="No collaborations found" description="No collaborations match your filters." className="py-16" />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {collaborations.map((collaboration) => (
              <CollaborationCard key={collaboration.id} collaboration={collaboration} />
            ))}
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-3">
          <Button variant="ghost" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            Previous
          </Button>
          <span className="text-sm text-stone">
            Page {page} of {totalPages}
          </span>
          <Button variant="ghost" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
            Next
          </Button>
        </div>
      )}
    </section>
  );
}
