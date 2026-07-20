import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { jobApplicationApi } from '@/api/job-application.api';
import { jobApi } from '@/api/job.api';
import { Card } from '@components/ui/Card';
import { Select } from '@components/ui/Select';
import { TextArea } from '@components/ui/TextArea';
import { Spinner } from '@components/ui/Spinner';
import { getApiErrorMessage } from '@utils/apiError';
import {
  APPLICATION_PIPELINE_STAGES,
  APPLICATION_STATUS_LABELS,
  type Application,
  type ApplicationStatus,
} from '@/types/job-application.types';
import type { Job } from '@/types/job.types';

function ApplicantRow({ application, onUpdated }: { application: Application; onUpdated: (app: Application) => void }) {
  const [notes, setNotes] = useState(application.notes ?? '');
  const [isSavingNotes, setIsSavingNotes] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleStatusChange(status: ApplicationStatus): Promise<void> {
    setIsUpdatingStatus(true);
    setError(null);
    try {
      const updated = await jobApplicationApi.updateStatus(application.id, { status });
      onUpdated(updated);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not update the application status.'));
    } finally {
      setIsUpdatingStatus(false);
    }
  }

  async function handleSaveNotes(): Promise<void> {
    setIsSavingNotes(true);
    setError(null);
    try {
      const updated = await jobApplicationApi.updateStatus(application.id, { notes });
      onUpdated(updated);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not save notes.'));
    } finally {
      setIsSavingNotes(false);
    }
  }

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="font-display text-base text-ivory-50">
            {application.designer?.displayName ?? 'Unknown designer'}
          </h3>
          {application.designer?.headline && (
            <p className="text-xs text-ivory-500">{application.designer.headline}</p>
          )}
          {application.matchScore && (
            <p className="mt-1 text-xs text-gold-400">
              Match score: {application.matchScore.score}/100 · Portfolio strength:{' '}
              {application.matchScore.portfolioStrength}/100
            </p>
          )}
        </div>
        <Select
          value={application.status}
          onChange={(event) => handleStatusChange(event.target.value as ApplicationStatus)}
          disabled={isUpdatingStatus}
          className="!py-1.5 text-xs"
        >
          {APPLICATION_PIPELINE_STAGES.map((stage) => (
            <option key={stage} value={stage}>
              {APPLICATION_STATUS_LABELS[stage]}
            </option>
          ))}
        </Select>
      </div>

      {application.coverNote && <p className="text-sm text-ivory-300">{application.coverNote}</p>}

      <div className="flex flex-wrap gap-3 text-xs text-ivory-500">
        {application.resumeUrl && (
          <a href={application.resumeUrl} target="_blank" rel="noreferrer" className="text-gold-400 hover:underline">
            View resume
          </a>
        )}
        {application.matchScore && <span>{application.matchScore.explanation}</span>}
      </div>

      <div className="flex items-end gap-2 border-t border-obsidian-600/60 pt-3">
        <TextArea
          label="Recruiter notes (private)"
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          className="min-h-[3rem] flex-1"
        />
        <button
          type="button"
          onClick={handleSaveNotes}
          disabled={isSavingNotes}
          className="rounded-lg bg-obsidian-700 px-3 py-2.5 text-xs text-ivory-200 hover:bg-obsidian-600 disabled:opacity-60"
        >
          Save
        </button>
      </div>

      {error && <p className="text-xs text-red-400">{error}</p>}
    </Card>
  );
}

export function JobApplicantsPage() {
  const { jobId } = useParams<{ jobId: string }>();
  const [job, setJob] = useState<Job | null>(null);
  const [applications, setApplications] = useState<Application[]>([]);
  const [statusFilter, setStatusFilter] = useState<ApplicationStatus | ''>('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!jobId) return;
    setIsLoading(true);
    Promise.all([jobApi.getJob(jobId), jobApplicationApi.listApplicants(jobId, { status: statusFilter || undefined })])
      .then(([jobResult, applicantsResult]) => {
        setJob(jobResult);
        setApplications(applicantsResult.items);
      })
      .catch((err: unknown) => setError(getApiErrorMessage(err, 'Could not load applicants.')))
      .finally(() => setIsLoading(false));
  }, [jobId, statusFilter]);

  function handleUpdated(updated: Application): void {
    setApplications((current) => current.map((app) => (app.id === updated.id ? updated : app)));
  }

  return (
    <section className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="font-display text-2xl font-semibold text-gold-400">
        Applicants{job ? ` — ${job.title}` : ''}
      </h1>

      <div className="mt-4">
        <Select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as ApplicationStatus | '')}>
          <option value="">All stages</option>
          {APPLICATION_PIPELINE_STAGES.map((stage) => (
            <option key={stage} value={stage}>
              {APPLICATION_STATUS_LABELS[stage]}
            </option>
          ))}
        </Select>
      </div>

      <div className="mt-6">
        {isLoading ? (
          <Spinner label="Loading applicants…" />
        ) : error ? (
          <p className="text-sm text-red-400">{error}</p>
        ) : applications.length === 0 ? (
          <p className="text-sm text-ivory-500">No applicants match this filter.</p>
        ) : (
          <div className="flex flex-col gap-4">
            {applications.map((application) => (
              <ApplicantRow key={application.id} application={application} onUpdated={handleUpdated} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
