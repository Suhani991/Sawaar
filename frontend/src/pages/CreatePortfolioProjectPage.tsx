import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate } from 'react-router-dom';
import { portfolioApi } from '@/api/portfolio.api';
import { Button } from '@components/ui/Button';
import { Input } from '@components/ui/Input';
import { TextArea } from '@components/ui/TextArea';
import { Card } from '@components/ui/Card';
import { Select } from '@components/ui/Select';
import { Tag } from '@design-system/components';
import { ROUTES } from '@constants/routes.constants';
import { getApiErrorMessage } from '@utils/apiError';
import { parseCommaList } from '@utils/parseCommaList';

const createProjectSchema = z.object({
  title: z.string().min(2, 'Title must be at least 2 characters').max(150),
  category: z.string().min(1, 'Category is required').max(100),
  subcategory: z.string().max(100).optional(),
  description: z.string().max(3000).optional(),
  tags: z.string().optional(),
  designProcess: z.string().max(5000).optional(),
  materialsUsed: z.string().optional(),
  visibility: z.enum(['public', 'private', 'draft']),
});

type CreateProjectFormValues = z.infer<typeof createProjectSchema>;

export function CreatePortfolioProjectPage() {
  const navigate = useNavigate();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CreateProjectFormValues>({
    resolver: zodResolver(createProjectSchema),
    defaultValues: { visibility: 'public' },
  });

  const tagPreview = parseCommaList(watch('tags') ?? '');

  async function onSubmit(values: CreateProjectFormValues): Promise<void> {
    setFormError(null);
    try {
      const project = await portfolioApi.createProject({
        title: values.title,
        category: values.category,
        subcategory: values.subcategory || undefined,
        description: values.description || undefined,
        designProcess: values.designProcess || undefined,
        tags: values.tags ? parseCommaList(values.tags) : undefined,
        materialsUsed: values.materialsUsed ? parseCommaList(values.materialsUsed) : undefined,
        visibility: values.visibility,
      });
      navigate(ROUTES.PORTFOLIO_EDIT(project.id));
    } catch (error) {
      setFormError(getApiErrorMessage(error, 'Could not create the project.'));
    }
  }

  return (
    <section className="mx-auto max-w-2xl px-4 py-8 sm:py-10">
      <p className="text-eyebrow">New Entry</p>
      <h1 className="font-display text-3xl text-charcoal">Start a New Project</h1>
      <p className="mt-1 text-sm text-stone">
        You can add images and videos right after creating the project.
      </p>

      <Card className="mt-6">
        <form className="flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)} noValidate>
          <Input label="Title" error={errors.title?.message} {...register('title')} />
          <div className="grid grid-cols-2 gap-4">
            <Input label="Category" error={errors.category?.message} {...register('category')} />
            <Input label="Subcategory" {...register('subcategory')} />
          </div>
          <TextArea
            label="Description"
            error={errors.description?.message}
            {...register('description')}
          />
          <div>
            <Input
              label="Tags (comma-separated)"
              placeholder="sustainable, monsoon, streetwear"
              {...register('tags')}
            />
            {tagPreview.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {tagPreview.map((tag, i) => (
                  <Tag key={`${tag}-${i}`}>{tag}</Tag>
                ))}
              </div>
            )}
          </div>
          <TextArea label="Design process" {...register('designProcess')} />
          <Input
            label="Materials used (comma-separated)"
            placeholder="Organic cotton, hand-dyed silk"
            {...register('materialsUsed')}
          />

          <Select label="Visibility" {...register('visibility')}>
            <option value="public">Public — visible to everyone</option>
            <option value="private">Private — only you</option>
            <option value="draft">Draft — work in progress</option>
          </Select>

          {formError && <p className="text-sm text-terracotta">{formError}</p>}

          <Button type="submit" isLoading={isSubmitting} className="mt-2 self-start">
            Create project
          </Button>
        </form>
      </Card>
    </section>
  );
}
