import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { jobApi } from '@/api/job.api';
import { interactionApi } from '@/api/interaction.api';
import { useAuth } from '@hooks/useAuth';
import { Badge } from '@components/ui/Badge';
import { Button } from '@components/ui/Button';
import { Card } from '@components/ui/Card';
import { Spinner } from '@components/ui/Spinner';
import { EngagementButton } from '@components/feed/EngagementButton';
import { ApplyJobModal } from '@components/jobs/ApplyJobModal';
import { getApiErrorMessage } from '@utils/apiError';
import type { Job } from '@/types/job.types';

export function JobDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { isAuthenticated, user } = useAuth();
  const [job, setJob] = useState<Job | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [applied, setApplied] = useState(false);

  useEffect(() => {
    if (!id) return;
    setIsLoading(true);
    jobApi
      .getJob(id)
      .then(setJob)
      .catch((err: unknown) => setError(getApiErrorMessage(err, 'Could not load this job.')))
      .finally(() => setIsLoading(false));
  }, [id]);

  if (isLoading) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-10">
        <Spinner label="Loading job…" />
      </section>
    );
  }

  if (error || !job) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-10">
        <p className="text-sm text-red-400">{error ?? 'Job not found.'}</p>
      </section>
    );
  }

  const canApply = isAuthenticated && user?.role === 'designer' && job.status === 'open';

  return (
    <section className="mx-auto max-w-3xl px-4 py-10">
      <Card>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl text-ivory-50">{job.title}</h1>
            <p className="mt-1 text-sm text-ivory-400">
              {job.companyName ?? 'Independent studio'} · {job.category}
            </p>
          </div>
          <Badge tone={job.status === 'open' ? 'success' : 'neutral'} className="capitalize">
            {job.status}
          </Badge>
        </div>

        <div className="mt-4 flex flex-wrap gap-4 text-sm text-ivory-400">
          <span className="capitalize">{job.type.replace('-', ' ')}</span>
          {job.experienceLevel && <span className="capitalize">{job.experienceLevel} level</span>}
          {job.location?.city && <span>{job.location.city}</span>}
          {job.location?.remote && <span>Remote</span>}
          {job.salaryRange?.min && (
            <span>
              {job.salaryRange.currency ?? ''} {job.salaryRange.min}
              {job.salaryRange.max ? `–${job.salaryRange.max}` : ''}
            </span>
          )}
          {job.deadline && <span>Apply by {new Date(job.deadline).toLocaleDateString()}</span>}
        </div>

        {job.requiredSkills.length > 0 && (
          <div className="mt-4">
            <h3 className="text-xs font-medium uppercase tracking-wide text-ivory-500">Required Skills</h3>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {job.requiredSkills.map((skill) => (
                <Badge key={skill} tone="gold">
                  {skill}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {job.preferredSkills.length > 0 && (
          <div className="mt-3">
            <h3 className="text-xs font-medium uppercase tracking-wide text-ivory-500">Preferred Skills</h3>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {job.preferredSkills.map((skill) => (
                <Badge key={skill}>{skill}</Badge>
              ))}
            </div>
          </div>
        )}

        <p className="mt-4 whitespace-pre-line text-sm text-ivory-200">{job.description}</p>

        <div className="mt-6 flex items-center justify-between border-t border-obsidian-600/60 pt-4">
          <EngagementButton
            active={job.bookmarkedByMe}
            count={job.bookmarksCount}
            activeGlyph="🔖"
            inactiveGlyph="⌸"
            label="Save job"
            onToggle={async () => (await interactionApi.toggleBookmark('job', job.id)).bookmarked}
          />
          {applied ? (
            <Badge tone="success">Application submitted</Badge>
          ) : (
            canApply && <Button onClick={() => setShowApplyModal(true)}>Apply Now</Button>
          )}
        </div>
      </Card>

      {showApplyModal && (
        <ApplyJobModal
          jobId={job.id}
          onClose={() => setShowApplyModal(false)}
          onApplied={() => {
            setShowApplyModal(false);
            setApplied(true);
          }}
        />
      )}
    </section>
  );
}
