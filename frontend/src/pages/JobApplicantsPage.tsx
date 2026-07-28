import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { jobApplicationApi } from '@/api/job-application.api';
import { jobApi } from '@/api/job.api';
import { Card } from '@components/ui/Card';
import { Select } from '@components/ui/Select';
import { TextArea } from '@components/ui/TextArea';
import { EmptyState, Skeleton } from '@design-system/components';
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
          <h3 className="font-display text-base text-charcoal">
            {application.designer?.displayName ?? 'Unknown designer'}
          </h3>
          {application.designer?.headline && (
            <p className="text-xs text-stone">{application.designer.headline}</p>
          )}
          {application.matchScore && (
            <p className="mt-1 text-xs text-clay">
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

      {application.coverNote && <p className="text-sm text-stone">{application.coverNote}</p>}

      <div className="flex flex-wrap gap-3 text-xs text-stone">
        {application.resumeUrl && (
          <a href={application.resumeUrl} target="_blank" rel="noreferrer" className="text-clay hover:underline">
            View resume
          </a>
        )}
        {application.matchScore && <span>{application.matchScore.explanation}</span>}
      </div>

      <div className="flex items-end gap-2 border-t border-beige/60 pt-3">
        <TextArea
          name="recruiterNotes"
          label="Recruiter notes (private)"
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          className="min-h-[3rem] flex-1"
        />
        <button
          type="button"
          onClick={handleSaveNotes}
          disabled={isSavingNotes}
          className="rounded-lg bg-sand px-3 py-2.5 text-xs text-charcoal hover:bg-beige disabled:opacity-60"
        >
          Save
        </button>
      </div>

      {error && <p className="text-xs text-terracotta">{error}</p>}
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
    <section className="mx-auto max-w-3xl px-4 py-8 sm:py-10">
      <p className="text-eyebrow">Candidate Pipeline</p>
      <h1 className="font-display text-3xl text-charcoal">Applicants{job ? ` — ${job.title}` : ''}</h1>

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
          <div className="flex flex-col gap-4">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-32 w-full rounded-2xl" />
            ))}
          </div>
        ) : error ? (
          <p className="text-sm text-terracotta">{error}</p>
        ) : applications.length === 0 ? (
          <EmptyState title="No applicants" description="No applicants match this filter yet." />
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
