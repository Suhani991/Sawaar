import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Bookmark, Heart, MessageCircle } from 'lucide-react';
import { portfolioApi } from '@/api/portfolio.api';
import { searchApi } from '@/api/search.api';
import { useAuth } from '@hooks/useAuth';
import { Badge } from '@components/ui/Badge';
import { Button } from '@components/ui/Button';
import { Card } from '@components/ui/Card';
import { ImagePreview } from '@components/portfolio/ImagePreview';
import { VideoPreview } from '@components/portfolio/VideoPreview';
import { AIAnalysisCard } from '@components/portfolio/AIAnalysisCard';
import { Dialog, Icon, Skeleton } from '@design-system/components';
import { ROUTES } from '@constants/routes.constants';
import { getApiErrorMessage } from '@utils/apiError';
import type { AiAnalysis, PortfolioMedia, ProjectWithMedia } from '@/types/portfolio.types';

function StatCount({ icon, count, label }: { icon: typeof Heart; count: number; label: string }) {
  return (
    <span className="flex items-center gap-1.5 text-sm text-stone" title={label}>
      <Icon icon={icon} size="sm" />
      {count}
    </span>
  );
}

export function PortfolioDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<ProjectWithMedia | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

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
    if (!id || !user || data?.project?.ownerId === user.id) return;
    searchApi.recordView('portfolio', id).catch(() => {
      // Best-effort — a failed view-history write shouldn't block the reader.
    });
  }, [id, user, data?.project.ownerId]);

  async function handleDelete(): Promise<void> {
    if (!id) return;
    setIsDeleting(true);
    try {
      await portfolioApi.deleteProject(id);
      navigate(ROUTES.PORTFOLIO_MY);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not delete the project.'));
      setIsDeleting(false);
      setShowDeleteConfirm(false);
    }
  }

  function handleAnalysisRetried(mediaId: string, analysis: AiAnalysis): void {
    setData((current) =>
      current
        ? { ...current, media: current.media.map((item) => (item.id === mediaId ? { ...item, analysis } : item)) }
        : current,
    );
  }

  if (isLoading) {
    return (
      <article className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:py-12">
        <Skeleton className="mb-8 aspect-[16/10] w-full rounded-2xl" />
        <Skeleton className="h-10 w-1/2" />
        <Skeleton className="mt-4 h-24 w-full" />
      </article>
    );
  }

  if (error || !data) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-sm text-terracotta">
        {error ?? 'Project not found.'}
      </div>
    );
  }

  const { project, media } = data;
  const isOwner = user?.id === project.ownerId;
  const heroMedia: PortfolioMedia | undefined =
    media.find((item) => item.id === project.thumbnailMediaId) ?? media[0];
  const galleryMedia = media.filter((item) => item.id !== heroMedia?.id);

  return (
    <article className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:py-12">
      {heroMedia && (
        <div className="img-zoom relative mb-8 aspect-[16/10] w-full overflow-hidden rounded-2xl bg-sand">
          {heroMedia.type === 'video' ? (
            <video src={heroMedia.url} poster={heroMedia.thumbnailUrl ?? undefined} controls className="h-full w-full object-cover" />
          ) : (
            <img src={heroMedia.url} alt={project.title} className="h-full w-full object-cover" />
          )}
        </div>
      )}

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-eyebrow text-clay">
            {project.category}
            {project.subcategory ? ` · ${project.subcategory}` : ''}
          </p>
          <div className="mt-1 flex items-center gap-2">
            <h1 className="font-display text-3xl text-charcoal">{project.title}</h1>
            {project.visibility !== 'public' && (
              <Badge tone="neutral" className="capitalize">
                {project.visibility}
              </Badge>
            )}
          </div>
        </div>

        {isOwner && (
          <div className="flex gap-2">
            <Link to={ROUTES.PORTFOLIO_EDIT(project.id)}>
              <Button variant="secondary">Edit</Button>
            </Link>
            <Button variant="danger" onClick={() => setShowDeleteConfirm(true)}>
              Delete
            </Button>
          </div>
        )}
      </div>

      <div className="mt-4 flex items-center gap-5 border-y border-beige py-3">
        <StatCount icon={Heart} count={project.likesCount} label="Appreciations" />
        <StatCount icon={MessageCircle} count={project.commentsCount} label="Comments" />
        <StatCount icon={Bookmark} count={project.bookmarksCount} label="Saves" />
      </div>

      {project.description && <p className="mt-6 text-lg leading-relaxed text-charcoal">{project.description}</p>}

      {project.tags.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {project.tags.map((tag, i) => (
            <Badge key={`${tag}-${i}`} tone="gold">
              {tag}
            </Badge>
          ))}
        </div>
      )}

      {galleryMedia.length > 0 && (
        <div className="mt-10">
          <h2 className="font-display text-xl text-charcoal">Gallery</h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {galleryMedia.map((item) =>
              item.type === 'video' ? (
                <VideoPreview key={item.id} src={item.url} posterUrl={item.thumbnailUrl} className="rounded-2xl" />
              ) : (
                <div key={item.id}>
                  <ImagePreview src={item.url} alt={project.title} className="rounded-2xl" />
                  <AIAnalysisCard
                    mediaId={item.id}
                    analysis={item.analysis}
                    isOwner={isOwner}
                    onRetried={(analysis) => handleAnalysisRetried(item.id, analysis)}
                  />
                </div>
              ),
            )}
          </div>
        </div>
      )}

      {media.length === 0 && <p className="mt-10 text-sm text-stone">No media uploaded yet.</p>}

      {project.designProcess && (
        <Card className="mt-10">
          <h2 className="font-display text-lg text-charcoal">Design Process</h2>
          <p className="mt-2 whitespace-pre-line text-sm text-stone">{project.designProcess}</p>
        </Card>
      )}

      {project.materialsUsed.length > 0 && (
        <Card className="mt-6">
          <h2 className="font-display text-lg text-charcoal">Materials Used</h2>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {project.materialsUsed.map((material) => (
              <Badge key={material} tone="neutral">
                {material}
              </Badge>
            ))}
          </div>
        </Card>
      )}

      <Dialog
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={handleDelete}
        title="Delete this project and all its media?"
        description="This cannot be undone."
        confirmLabel="Delete"
        tone="danger"
        isConfirming={isDeleting}
      />
    </article>
  );
}
