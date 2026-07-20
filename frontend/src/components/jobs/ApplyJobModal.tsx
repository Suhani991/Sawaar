import { useEffect, useState } from 'react';
import { Button } from '@components/ui/Button';
import { TextArea } from '@components/ui/TextArea';
import { Select } from '@components/ui/Select';
import { Card } from '@components/ui/Card';
import { jobApplicationApi } from '@/api/job-application.api';
import { portfolioApi } from '@/api/portfolio.api';
import { getApiErrorMessage } from '@utils/apiError';
import type { Application } from '@/types/job-application.types';
import type { PortfolioProject } from '@/types/portfolio.types';

interface ApplyJobModalProps {
  jobId: string;
  onClose: () => void;
  onApplied: (application: Application) => void;
}

export function ApplyJobModal({ jobId, onClose, onApplied }: ApplyJobModalProps) {
  const [coverNote, setCoverNote] = useState('');
  const [attachedPortfolioProjectId, setAttachedPortfolioProjectId] = useState('');
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [projects, setProjects] = useState<PortfolioProject[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    portfolioApi
      .listMyProjects({ limit: 50 })
      .then((result) => setProjects(result.items))
      .catch(() => {
        // A designer with no portfolio yet can still apply without attaching a project.
      });
  }, []);

  function handleResumeChange(files: FileList | null): void {
    const file = files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf') {
      setError('Resume must be a PDF file.');
      return;
    }
    setError(null);
    setResumeFile(file);
  }

  async function handleSubmit(): Promise<void> {
    setIsSubmitting(true);
    setError(null);
    try {
      const application = await jobApplicationApi.apply(
        jobId,
        {
          coverNote: coverNote.trim() || undefined,
          attachedPortfolioProjectId: attachedPortfolioProjectId || undefined,
        },
        resumeFile ?? undefined,
      );
      onApplied(application);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not submit your application.'));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-20 flex items-start justify-center overflow-y-auto bg-obsidian-950/80 px-4 py-10">
      <Card className="w-full max-w-lg">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-gold-400">Apply for this role</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="text-ivory-400 hover:text-ivory-100">
            ×
          </button>
        </div>

        <div className="mt-4 flex flex-col gap-4">
          <TextArea
            label="Cover letter"
            placeholder="Tell the recruiter why you're a great fit…"
            value={coverNote}
            onChange={(event) => setCoverNote(event.target.value)}
          />

          {projects.length > 0 && (
            <Select
              label="Attach a portfolio project (optional)"
              value={attachedPortfolioProjectId}
              onChange={(event) => setAttachedPortfolioProjectId(event.target.value)}
            >
              <option value="">None</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.title}
                </option>
              ))}
            </Select>
          )}

          <label className="flex flex-col gap-1.5 text-sm font-medium text-ivory-200">
            Resume (PDF, optional)
            <input
              type="file"
              accept="application/pdf"
              onChange={(event) => handleResumeChange(event.target.files)}
              className="rounded-lg border border-obsidian-500 bg-obsidian-800/80 px-3 py-2.5 text-sm text-ivory-300 file:mr-3 file:rounded-md file:border-0 file:bg-gold-500 file:px-3 file:py-1.5 file:text-obsidian-950"
            />
            {resumeFile && <span className="text-xs text-ivory-500">{resumeFile.name}</span>}
          </label>

          {error && <p className="text-sm text-red-400">{error}</p>}

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={handleSubmit} isLoading={isSubmitting}>
              Submit Application
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
