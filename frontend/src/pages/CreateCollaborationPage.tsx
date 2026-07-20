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
    <section className="mx-auto max-w-2xl px-4 py-10">
      <Card>
        <h1 className="font-display text-2xl font-semibold text-gold-400">Start a Collaboration</h1>
        <p className="mt-1 text-sm text-ivory-400">
          Describe your project so the right collaborators can find it — or you can invite them directly.
        </p>

        <div className="mt-6 flex flex-col gap-4">
          <Input label="Project title" value={title} onChange={(event) => setTitle(event.target.value)} />
          <TextArea
            label="Description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
          <Input label="Fashion category" value={category} onChange={(event) => setCategory(event.target.value)} />
          <Input
            label="Required skills (comma-separated)"
            placeholder="Pattern Making, Draping, Illustration"
            value={requiredSkills}
            onChange={(event) => setRequiredSkills(event.target.value)}
          />
          <Input
            label="Expected deliverables (comma-separated)"
            placeholder="Final lookbook, 5 garments"
            value={expectedDeliverables}
            onChange={(event) => setExpectedDeliverables(event.target.value)}
          />

          <div className="grid grid-cols-2 gap-4">
            <Select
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
              label="Visibility"
              value={visibility}
              onChange={(event) => setVisibility(event.target.value as 'public' | 'private')}
            >
              <option value="public">Public — visible to everyone</option>
              <option value="private">Private — invite-only</option>
            </Select>
          </div>

          <Input
            label="Maximum team size"
            type="number"
            min={1}
            max={50}
            value={maxTeamSize}
            onChange={(event) => setMaxTeamSize(Number(event.target.value))}
          />

          <label className="flex flex-col gap-1.5 text-sm font-medium text-ivory-200">
            Mood board image (optional)
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(event) => setMoodBoard(event.target.files?.[0] ?? null)}
              className="rounded-lg border border-obsidian-500 bg-obsidian-800/80 px-3 py-2.5 text-sm text-ivory-300 file:mr-3 file:rounded-md file:border-0 file:bg-gold-500 file:px-3 file:py-1.5 file:text-obsidian-950"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-sm font-medium text-ivory-200">
            Reference images (optional, up to 10)
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={(event) => setReferenceImages(Array.from(event.target.files ?? []).slice(0, 10))}
              className="rounded-lg border border-obsidian-500 bg-obsidian-800/80 px-3 py-2.5 text-sm text-ivory-300 file:mr-3 file:rounded-md file:border-0 file:bg-gold-500 file:px-3 file:py-1.5 file:text-obsidian-950"
            />
          </label>

          {error && <p className="text-sm text-red-400">{error}</p>}

          <Button onClick={handleSubmit} isLoading={isSubmitting}>
            Create Collaboration
          </Button>
        </div>
      </Card>
    </section>
  );
}
