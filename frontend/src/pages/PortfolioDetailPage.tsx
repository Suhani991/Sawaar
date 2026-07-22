import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { portfolioApi } from '@/api/portfolio.api';
import { searchApi } from '@/api/search.api';
import { useAuth } from '@hooks/useAuth';
import { Badge } from '@components/ui/Badge';
import { Button } from '@components/ui/Button';
import { Card } from '@components/ui/Card';
import { Spinner } from '@components/ui/Spinner';
import { ImagePreview } from '@components/portfolio/ImagePreview';
import { VideoPreview } from '@components/portfolio/VideoPreview';
import { AIAnalysisCard } from '@components/portfolio/AIAnalysisCard';
import { ROUTES } from '@constants/routes.constants';
import { getApiErrorMessage } from '@utils/apiError';
import type { AiAnalysis, ProjectWithMedia } from '@/types/portfolio.types';

export function PortfolioDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<ProjectWithMedia | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    setIsLoading(true);
    portfolioApi
      .getProject(id)
      .then(setData)
      .catch((err: unknown) => setError(getApiErrorMessage(err, 'Project not found.')))
      .finally(() => setIsLoading(false));
  }, [id]);

  // Feeds Analytics' "Portfolio Views"/"Recruiter Profile Visits" — skip logging a
  // viewer's own visits to their own project, same as the backend's own viewsCount guard.
  useEffect(() => {
    if (!id || !user || data?.project.ownerId === user.id) return;
    searchApi.recordView('portfolio', id).catch(() => {
      // Best-effort — a failed view-history write shouldn't block the reader.
    });
  }, [id, user, data?.project.ownerId]);

  async function handleDelete(): Promise<void> {
    if (!id || !window.confirm('Delete this project and all its media? This cannot be undone.')) {
      return;
    }
    await portfolioApi.deleteProject(id);
    navigate(ROUTES.PORTFOLIO_MY);
  }

  function handleAnalysisRetried(mediaId: string, analysis: AiAnalysis): void {
    setData((current) =>
      current
        ? {
            ...current,
            media: current.media.map((item) => (item.id === mediaId ? { ...item, analysis } : item)),
          }
        : current,
    );
  }

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner label="Loading project…" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-red-400">
        {error ?? 'Project not found.'}
      </div>
    );
  }

  const { project, media } = data;
  const isOwner = user?.id === project.ownerId;

  return (
    <section className="mx-auto max-w-5xl px-4 py-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-display text-2xl font-semibold text-ivory-50">{project.title}</h1>
            {project.visibility !== 'public' && (
              <Badge tone="neutral" className="capitalize">
                {project.visibility}
              </Badge>
            )}
          </div>
          <p className="mt-1 text-sm text-gold-400">
            {project.category}
            {project.subcategory ? ` · ${project.subcategory}` : ''}
          </p>
        </div>

        {isOwner && (
          <div className="flex gap-2">
            <Link to={ROUTES.PORTFOLIO_EDIT(project.id)}>
              <Button variant="secondary">Edit</Button>
            </Link>
            <Button variant="danger" onClick={handleDelete}>
              Delete
            </Button>
          </div>
        )}
      </div>

      {project.description && <p className="mt-4 text-ivory-200">{project.description}</p>}

      {project.tags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {project.tags.map((tag) => (
            <Badge key={tag} tone="gold">
              {tag}
            </Badge>
          ))}
        </div>
      )}

      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {media.length === 0 ? (
          <p className="col-span-full text-sm text-ivory-500">No media uploaded yet.</p>
        ) : (
          media.map((item) =>
            item.type === 'video' ? (
              <VideoPreview key={item.id} src={item.url} posterUrl={item.thumbnailUrl} />
            ) : (
              <div key={item.id}>
                <ImagePreview src={item.url} alt={project.title} />
                <AIAnalysisCard
                  mediaId={item.id}
                  analysis={item.analysis}
                  isOwner={isOwner}
                  onRetried={(analysis) => handleAnalysisRetried(item.id, analysis)}
                />
              </div>
            ),
          )
        )}
      </div>

      {project.designProcess && (
        <Card className="mt-8">
          <h2 className="font-display text-lg text-gold-400">Design Process</h2>
          <p className="mt-2 whitespace-pre-line text-sm text-ivory-200">{project.designProcess}</p>
        </Card>
      )}

      {project.materialsUsed.length > 0 && (
        <Card className="mt-6">
          <h2 className="font-display text-lg text-gold-400">Materials Used</h2>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {project.materialsUsed.map((material) => (
              <Badge key={material} tone="neutral">
                {material}
              </Badge>
            ))}
          </div>
        </Card>
      )}
    </section>
  );
}
