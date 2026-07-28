import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Eye } from 'lucide-react';
import { portfolioApi } from '@/api/portfolio.api';
import { Button } from '@components/ui/Button';
import { Input } from '@components/ui/Input';
import { TextArea } from '@components/ui/TextArea';
import { Card } from '@components/ui/Card';
import { Select } from '@components/ui/Select';
import { Badge } from '@components/ui/Badge';
import { MediaUpload } from '@components/portfolio/MediaUpload';
import { ImagePreview } from '@components/portfolio/ImagePreview';
import { VideoPreview } from '@components/portfolio/VideoPreview';
import { Dialog, Icon, Skeleton, Tag } from '@design-system/components';
import { ROUTES } from '@constants/routes.constants';
import { getApiErrorMessage } from '@utils/apiError';
import { parseCommaList } from '@utils/parseCommaList';
import type { PortfolioMedia, PortfolioProject } from '@/types/portfolio.types';

interface ProjectFormValues {
  title: string;
  category: string;
  subcategory: string;
  description: string;
  tags: string;
  designProcess: string;
  materialsUsed: string;
  visibility: 'public' | 'private' | 'draft';
}

function toFormValues(project: PortfolioProject): ProjectFormValues {
  return {
    title: project.title,
    category: project.category,
    subcategory: project.subcategory ?? '',
    description: project.description ?? '',
    tags: project.tags.join(', '),
    designProcess: project.designProcess ?? '',
    materialsUsed: project.materialsUsed.join(', '),
    visibility: project.visibility,
  };
}

export function EditPortfolioProjectPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [project, setProject] = useState<PortfolioProject | null>(null);
  const [media, setMedia] = useState<PortfolioMedia[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmDeleteMediaId, setConfirmDeleteMediaId] = useState<string | null>(null);
  const [confirmDeleteProject, setConfirmDeleteProject] = useState(false);
  const [isDeletingProject, setIsDeletingProject] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ProjectFormValues>();

  const tagPreview = parseCommaList(watch('tags') ?? '');

  useEffect(() => {
    if (!id) return;
    portfolioApi
      .getProject(id)
      .then((result) => {
        setProject(result.project);
        setMedia(result.media);
        reset(toFormValues(result.project));
      })
      .catch((err: unknown) => setLoadError(getApiErrorMessage(err, 'Project not found.')))
      .finally(() => setIsLoading(false));
  }, [id, reset]);

  async function onSubmit(values: ProjectFormValues): Promise<void> {
    if (!id) return;
    setActionError(null);
    try {
      const updated = await portfolioApi.updateProject(id, {
        title: values.title,
        category: values.category,
        subcategory: values.subcategory || undefined,
        description: values.description || undefined,
        designProcess: values.designProcess || undefined,
        tags: parseCommaList(values.tags),
        materialsUsed: parseCommaList(values.materialsUsed),
        visibility: values.visibility,
      });
      setProject(updated);
    } catch (error) {
      setActionError(getApiErrorMessage(error, 'Could not save changes.'));
    }
  }

  async function handleMediaUpload(files: File[]): Promise<void> {
    if (!id) return;
    const uploaded = await portfolioApi.uploadMedia(id, files);
    setMedia((current) => [...current, ...uploaded]);
    setProject((current) =>
      current ? { ...current, mediaCount: current.mediaCount + uploaded.length } : current,
    );
  }

  async function handleDeleteMedia(mediaId: string): Promise<void> {
    try {
      await portfolioApi.deleteMedia(mediaId);
      setMedia((current) => current.filter((item) => item.id !== mediaId));
    } catch (error) {
      setActionError(getApiErrorMessage(error, 'Could not remove media.'));
    } finally {
      setConfirmDeleteMediaId(null);
    }
  }

  async function handleSetThumbnail(mediaId: string): Promise<void> {
    if (!id) return;
    try {
      const updated = await portfolioApi.setThumbnail(id, mediaId);
      setProject(updated);
    } catch (error) {
      setActionError(getApiErrorMessage(error, 'Could not set thumbnail.'));
    }
  }

  async function handleDeleteProject(): Promise<void> {
    if (!id) return;
    setIsDeletingProject(true);
    try {
      await portfolioApi.deleteProject(id);
      navigate(ROUTES.PORTFOLIO_MY);
    } catch (error) {
      setActionError(getApiErrorMessage(error, 'Could not delete the project.'));
      setIsDeletingProject(false);
      setConfirmDeleteProject(false);
    }
  }

  async function handleReorder(index: number, direction: -1 | 1): Promise<void> {
    if (!id) return;
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= media.length) return;

    const reordered = [...media];
    [reordered[index], reordered[targetIndex]] = [reordered[targetIndex], reordered[index]];
    setMedia(reordered);

    try {
      await portfolioApi.reorderMedia(
        id,
        reordered.map((item) => item.id),
      );
    } catch (error) {
      setMedia(media);
      setActionError(getApiErrorMessage(error, 'Could not reorder media.'));
    }
  }

  if (isLoading) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-8 sm:py-10">
        <div className="flex flex-col gap-6">
          <Skeleton className="h-10 w-1/2" />
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
      </section>
    );
  }

  if (loadError || !project) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-terracotta">
        {loadError ?? 'Project not found.'}
      </div>
    );
  }

  return (
    <section className="mx-auto max-w-3xl px-4 py-8 sm:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-eyebrow">Editing</p>
          <h1 className="font-display text-3xl text-charcoal">{project.title}</h1>
        </div>
        <Link to={ROUTES.PORTFOLIO_DETAIL(project.id)} target="_blank" rel="noreferrer">
          <Button variant="secondary">
            <Icon icon={Eye} size="sm" /> Preview
          </Button>
        </Link>
      </div>

      <Card className="mt-6">
        <form className="flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)} noValidate>
          <Input
            label="Title"
            error={errors.title?.message}
            {...register('title', { required: 'Required' })}
          />
          <div className="grid grid-cols-2 gap-4">
            <Input label="Category" {...register('category', { required: 'Required' })} />
            <Input label="Subcategory" {...register('subcategory')} />
          </div>
          <TextArea label="Description" {...register('description')} />
          <div>
            <Input label="Tags (comma-separated)" {...register('tags')} />
            {tagPreview.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {tagPreview.map((tag, i) => (
                  <Tag key={`${tag}-${i}`}>{tag}</Tag>
                ))}
              </div>
            )}
          </div>
          <TextArea label="Design process" {...register('designProcess')} />
          <Input label="Materials used (comma-separated)" {...register('materialsUsed')} />

          <Select label="Visibility" {...register('visibility')}>
            <option value="public">Public</option>
            <option value="private">Private</option>
            <option value="draft">Draft</option>
          </Select>

          {actionError && <p className="text-sm text-terracotta">{actionError}</p>}

          <div className="flex gap-3">
            <Button type="submit" isLoading={isSubmitting}>
              Save changes
            </Button>
            <Button type="button" variant="danger" onClick={() => setConfirmDeleteProject(true)}>
              Delete project
            </Button>
          </div>
        </form>
      </Card>

      <Card className="mt-6">
        <h2 className="font-display text-lg text-charcoal">Media</h2>
        {media.length > 1 && <p className="mt-1 text-xs text-stone">Use the arrows to reorder the gallery.</p>}

        {media.length > 0 && (
          <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4">
            {media.map((item, index) => (
              <div key={item.id} className="flex flex-col gap-1.5">
                {item.type === 'video' ? (
                  <VideoPreview
                    src={item.url}
                    posterUrl={item.thumbnailUrl}
                    onRemove={() => setConfirmDeleteMediaId(item.id)}
                  />
                ) : (
                  <ImagePreview
                    src={item.url}
                    alt={project.title}
                    onRemove={() => setConfirmDeleteMediaId(item.id)}
                  />
                )}

                <div className="flex items-center justify-center gap-1">
                  <button
                    type="button"
                    onClick={() => void handleReorder(index, -1)}
                    disabled={index === 0}
                    aria-label="Move earlier in the gallery"
                    className="flex h-6 w-6 items-center justify-center rounded-full text-stone transition-colors duration-150 hover:bg-sand hover:text-charcoal disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    <Icon icon={ArrowLeft} size="xs" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleReorder(index, 1)}
                    disabled={index === media.length - 1}
                    aria-label="Move later in the gallery"
                    className="flex h-6 w-6 items-center justify-center rounded-full text-stone transition-colors duration-150 hover:bg-sand hover:text-charcoal disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    <Icon icon={ArrowRight} size="xs" />
                  </button>
                </div>

                {project.thumbnailMediaId === item.id ? (
                  <Badge tone="gold" className="justify-center">
                    Thumbnail
                  </Badge>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleSetThumbnail(item.id)}
                    className="text-xs text-stone hover:text-clay"
                  >
                    Set as thumbnail
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        <div className="mt-6">
          <MediaUpload onUpload={handleMediaUpload} />
        </div>
      </Card>

      <Dialog
        isOpen={confirmDeleteMediaId !== null}
        onClose={() => setConfirmDeleteMediaId(null)}
        onConfirm={() => confirmDeleteMediaId && handleDeleteMedia(confirmDeleteMediaId)}
        title="Remove this media item?"
        confirmLabel="Remove"
        tone="danger"
      />
      <Dialog
        isOpen={confirmDeleteProject}
        onClose={() => setConfirmDeleteProject(false)}
        onConfirm={handleDeleteProject}
        title="Delete this project and all its media?"
        description="This cannot be undone."
        confirmLabel="Delete"
        tone="danger"
        isConfirming={isDeletingProject}
      />
    </section>
  );
}
