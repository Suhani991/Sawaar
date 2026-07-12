import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import { portfolioApi } from '@/api/portfolio.api';
import { Button } from '@components/ui/Button';
import { Input } from '@components/ui/Input';
import { TextArea } from '@components/ui/TextArea';
import { Card } from '@components/ui/Card';
import { Spinner } from '@components/ui/Spinner';
import { Badge } from '@components/ui/Badge';
import { MediaUpload } from '@components/portfolio/MediaUpload';
import { ImagePreview } from '@components/portfolio/ImagePreview';
import { VideoPreview } from '@components/portfolio/VideoPreview';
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

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProjectFormValues>();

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
    if (!window.confirm('Remove this media item?')) return;
    try {
      await portfolioApi.deleteMedia(mediaId);
      setMedia((current) => current.filter((item) => item.id !== mediaId));
    } catch (error) {
      setActionError(getApiErrorMessage(error, 'Could not remove media.'));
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
    if (!id || !window.confirm('Delete this project and all its media? This cannot be undone.')) {
      return;
    }
    await portfolioApi.deleteProject(id);
    navigate(ROUTES.PORTFOLIO_MY);
  }

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner label="Loading project…" />
      </div>
    );
  }

  if (loadError || !project) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-red-400">
        {loadError ?? 'Project not found.'}
      </div>
    );
  }

  return (
    <section className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="font-display text-2xl font-semibold text-gold-400">Edit Project</h1>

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
          <Input label="Tags (comma-separated)" {...register('tags')} />
          <TextArea label="Design process" {...register('designProcess')} />
          <Input label="Materials used (comma-separated)" {...register('materialsUsed')} />

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-ivory-200">Visibility</label>
            <select
              className="rounded-lg border border-obsidian-500 bg-obsidian-800/80 px-3 py-2.5 text-sm text-ivory-50 focus:border-gold-500 focus:outline-none focus:ring-1 focus:ring-gold-500"
              {...register('visibility')}
            >
              <option value="public">Public</option>
              <option value="private">Private</option>
              <option value="draft">Draft</option>
            </select>
          </div>

          {actionError && <p className="text-sm text-red-400">{actionError}</p>}

          <div className="flex gap-3">
            <Button type="submit" isLoading={isSubmitting}>
              Save changes
            </Button>
            <Button type="button" variant="danger" onClick={handleDeleteProject}>
              Delete project
            </Button>
          </div>
        </form>
      </Card>

      <Card className="mt-6">
        <h2 className="font-display text-lg text-gold-400">Media</h2>

        {media.length > 0 && (
          <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4">
            {media.map((item) => (
              <div key={item.id} className="flex flex-col gap-1.5">
                {item.type === 'video' ? (
                  <VideoPreview
                    src={item.url}
                    posterUrl={item.thumbnailUrl}
                    onRemove={() => handleDeleteMedia(item.id)}
                  />
                ) : (
                  <ImagePreview
                    src={item.url}
                    alt={project.title}
                    onRemove={() => handleDeleteMedia(item.id)}
                  />
                )}
                {project.thumbnailMediaId === item.id ? (
                  <Badge tone="gold" className="justify-center">
                    Thumbnail
                  </Badge>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleSetThumbnail(item.id)}
                    className="text-xs text-ivory-500 hover:text-gold-400"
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
    </section>
  );
}
