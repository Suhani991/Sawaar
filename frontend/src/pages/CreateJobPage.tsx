import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate } from 'react-router-dom';
import { jobApi } from '@/api/job.api';
import { Button } from '@components/ui/Button';
import { Input } from '@components/ui/Input';
import { TextArea } from '@components/ui/TextArea';
import { Card } from '@components/ui/Card';
import { ROUTES } from '@constants/routes.constants';
import { getApiErrorMessage } from '@utils/apiError';
import { parseCommaList } from '@utils/parseCommaList';

const createJobSchema = z.object({
  title: z.string().min(2, 'Title must be at least 2 characters').max(150),
  companyName: z.string().max(150).optional(),
  description: z.string().min(1, 'Description is required').max(5000),
  category: z.string().min(1, 'Category is required').max(100),
  requiredSkills: z.string().optional(),
  preferredSkills: z.string().optional(),
  experienceLevel: z.enum(['entry', 'mid', 'senior', '']).optional(),
  type: z.enum(['full-time', 'part-time', 'freelance', 'internship']),
  city: z.string().optional(),
  remote: z.boolean().optional(),
  deadline: z.string().optional(),
});

type CreateJobFormValues = z.infer<typeof createJobSchema>;

export function CreateJobPage() {
  const navigate = useNavigate();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CreateJobFormValues>({
    resolver: zodResolver(createJobSchema),
    defaultValues: { type: 'full-time' },
  });

  async function onSubmit(values: CreateJobFormValues): Promise<void> {
    setFormError(null);
    try {
      await jobApi.createJob({
        title: values.title,
        companyName: values.companyName || undefined,
        description: values.description,
        category: values.category,
        requiredSkills: values.requiredSkills ? parseCommaList(values.requiredSkills) : undefined,
        preferredSkills: values.preferredSkills
          ? parseCommaList(values.preferredSkills)
          : undefined,
        experienceLevel: values.experienceLevel || undefined,
        type: values.type,
        location:
          values.city || values.remote
            ? { city: values.city || undefined, remote: values.remote }
            : undefined,
        deadline: values.deadline || undefined,
      });
      navigate(ROUTES.JOBS_MY);
    } catch (error) {
      setFormError(getApiErrorMessage(error, 'Could not post this job.'));
    }
  }

  return (
    <section className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="font-display text-2xl font-semibold text-gold-400">Post a Job</h1>
      <p className="mt-1 text-sm text-ivory-400">
        TalentMatch AI will surface and rank the best-fit designers once you generate recommendations.
      </p>

      <Card className="mt-6">
        <form className="flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)} noValidate>
          <Input label="Job title" error={errors.title?.message} {...register('title')} />
          <div className="grid grid-cols-2 gap-4">
            <Input label="Company name" {...register('companyName')} />
            <Input label="Category" error={errors.category?.message} {...register('category')} />
          </div>
          <TextArea
            label="Description"
            error={errors.description?.message}
            {...register('description')}
          />
          <Input
            label="Required skills (comma-separated)"
            placeholder="Pattern Making, Draping, Illustrator"
            {...register('requiredSkills')}
          />
          <Input
            label="Preferred skills (comma-separated)"
            placeholder="Sustainable Design"
            {...register('preferredSkills')}
          />

          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-ivory-200">Experience level</label>
              <select
                className="rounded-lg border border-obsidian-500 bg-obsidian-800/80 px-3 py-2.5 text-sm text-ivory-50 focus:border-gold-500 focus:outline-none focus:ring-1 focus:ring-gold-500"
                {...register('experienceLevel')}
              >
                <option value="">Any</option>
                <option value="entry">Entry</option>
                <option value="mid">Mid</option>
                <option value="senior">Senior</option>
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-ivory-200">Employment type</label>
              <select
                className="rounded-lg border border-obsidian-500 bg-obsidian-800/80 px-3 py-2.5 text-sm text-ivory-50 focus:border-gold-500 focus:outline-none focus:ring-1 focus:ring-gold-500"
                {...register('type')}
              >
                <option value="full-time">Full-time</option>
                <option value="part-time">Part-time</option>
                <option value="freelance">Freelance</option>
                <option value="internship">Internship</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 items-end gap-4">
            <Input label="City" {...register('city')} />
            <label className="mb-2.5 flex items-center gap-2 text-sm text-ivory-200">
              <input type="checkbox" className="h-4 w-4 accent-gold-500" {...register('remote')} />
              Remote friendly
            </label>
          </div>

          <Input label="Application deadline" type="date" {...register('deadline')} />

          {formError && <p className="text-sm text-red-400">{formError}</p>}

          <Button type="submit" isLoading={isSubmitting} className="mt-2 self-start">
            Post job
          </Button>
        </form>
      </Card>
    </section>
  );
}
