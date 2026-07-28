import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { collaborationApi } from '@/api/collaboration.api';
import { Button } from '@components/ui/Button';
import { Input } from '@components/ui/Input';
import { TextArea } from '@components/ui/TextArea';
import { Select } from '@components/ui/Select';
import { Card } from '@components/ui/Card';
import { ROUTES } from '@constants/routes.constants';
import { getApiErrorMessage } from '@utils/apiError';
import { parseCommaList } from '@utils/parseCommaList';
import type { ProjectType } from '@/types/collaboration.types';

const PROJECT_TYPES: ProjectType[] = ['personal', 'commercial', 'competition', 'student', 'other'];

export function CreateCollaborationPage() {
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [requiredSkills, setRequiredSkills] = useState('');
  const [expectedDeliverables, setExpectedDeliverables] = useState('');
  const [projectType, setProjectType] = useState<ProjectType>('personal');
  const [visibility, setVisibility] = useState<'public' | 'private'>('public');
  const [maxTeamSize, setMaxTeamSize] = useState(6);
  const [moodBoard, setMoodBoard] = useState<File | null>(null);
  const [referenceImages, setReferenceImages] = useState<File[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(): Promise<void> {
    if (!title.trim() || !description.trim() || !category.trim()) {
      setError('Title, description, and category are required.');
      return;
    }
    setIsSubmitting(true);
    setError(null);
    try {
      const collaboration = await collaborationApi.createCollaboration(
        {
          title: title.trim(),
          description: description.trim(),
          category: category.trim(),
          requiredSkills: requiredSkills ? parseCommaList(requiredSkills) : undefined,
          expectedDeliverables: expectedDeliverables ? parseCommaList(expectedDeliverables) : undefined,
          projectType,
          visibility,
          maxTeamSize,
        },
        moodBoard ?? undefined,
        referenceImages,
      );
      navigate(ROUTES.COLLABORATION_DETAIL(collaboration.id));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not create the collaboration.'));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="mx-auto max-w-2xl px-4 py-8 sm:py-10">
      <p className="text-eyebrow">Collaborations</p>
      <Card className="mt-2">
        <h1 className="font-display text-3xl text-charcoal">Start a Collaboration</h1>
        <p className="mt-1 text-sm text-stone">
          Describe your project so the right collaborators can find it — or you can invite them directly.
        </p>

        <div className="mt-6 flex flex-col gap-4">
          <Input name="title" label="Project title" value={title} onChange={(event) => setTitle(event.target.value)} />
          <TextArea
            name="description"
            label="Description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
          <Input name="category" label="Fashion category" value={category} onChange={(event) => setCategory(event.target.value)} />
          <Input
            name="requiredSkills"
            label="Required skills (comma-separated)"
            placeholder="Pattern Making, Draping, Illustration"
            value={requiredSkills}
            onChange={(event) => setRequiredSkills(event.target.value)}
          />
          <Input
            name="expectedDeliverables"
            label="Expected deliverables (comma-separated)"
            placeholder="Final lookbook, 5 garments"
            value={expectedDeliverables}
            onChange={(event) => setExpectedDeliverables(event.target.value)}
          />

          <div className="grid grid-cols-2 gap-4">
            <Select
              name="projectType"
              label="Project type"
              value={projectType}
              onChange={(event) => setProjectType(event.target.value as ProjectType)}
            >
              {PROJECT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
            <Select
              name="visibility"
              label="Visibility"
              value={visibility}
              onChange={(event) => setVisibility(event.target.value as 'public' | 'private')}
            >
              <option value="public">Public — visible to everyone</option>
              <option value="private">Private — invite-only</option>
            </Select>
          </div>

          <Input
            name="maxTeamSize"
            label="Maximum team size"
            type="number"
            min={1}
            max={50}
            value={maxTeamSize}
            onChange={(event) => setMaxTeamSize(Number(event.target.value))}
          />

          <label className="flex flex-col gap-1.5 text-sm font-medium text-charcoal">
            Mood board image (optional)
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(event) => setMoodBoard(event.target.files?.[0] ?? null)}
              className="rounded-lg border border-beige bg-linen/80 px-3 py-2.5 text-sm text-stone file:mr-3 file:rounded-md file:border-0 file:bg-charcoal file:px-3 file:py-1.5 file:text-ivory"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-sm font-medium text-charcoal">
            Reference images (optional, up to 10)
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={(event) => setReferenceImages(Array.from(event.target.files ?? []).slice(0, 10))}
              className="rounded-lg border border-beige bg-linen/80 px-3 py-2.5 text-sm text-stone file:mr-3 file:rounded-md file:border-0 file:bg-charcoal file:px-3 file:py-1.5 file:text-ivory"
            />
          </label>

          {error && <p className="text-sm text-terracotta">{error}</p>}

          <Button onClick={handleSubmit} isLoading={isSubmitting}>
            Create Collaboration
          </Button>
        </div>
      </Card>
    </section>
  );
}
