import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Bookmark, Calendar, CheckCircle2, MapPin } from 'lucide-react';
import { jobApi } from '@/api/job.api';
import { interactionApi } from '@/api/interaction.api';
import { useAuth } from '@hooks/useAuth';
import { Badge } from '@components/ui/Badge';
import { Button } from '@components/ui/Button';
import { Card } from '@components/ui/Card';
import { Icon, Skeleton } from '@design-system/components';
import { EngagementButton } from '@components/feed/EngagementButton';
import { ApplyJobModal } from '@components/jobs/ApplyJobModal';
import { JobCard } from '@components/jobs/JobCard';
import { GridLayout } from '@design-system/layouts';
import { getApiErrorMessage } from '@utils/apiError';
import type { Job } from '@/types/job.types';

function formatSalary(job: Job): string | null {
  if (!job.salaryRange?.min) return null;
  const currency = job.salaryRange.currency ?? '';
  return job.salaryRange.max
    ? `${currency} ${job.salaryRange.min.toLocaleString()}–${job.salaryRange.max.toLocaleString()}`
    : `${currency} ${job.salaryRange.min.toLocaleString()}+`;
}

export function JobDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { isAuthenticated, user } = useAuth();
  const [job, setJob] = useState<Job | null>(null);
  const [similarJobs, setSimilarJobs] = useState<Job[]>([]);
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

  useEffect(() => {
    if (!job) return;
    jobApi
      .listPublicJobs({ category: job.category, limit: 4 })
      .then((result) => setSimilarJobs(result.items.filter((item) => item.id !== job.id).slice(0, 3)))
      .catch(() => setSimilarJobs([]));
  }, [job]);

  if (isLoading) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-8 sm:py-10">
        <Skeleton className="h-64 w-full rounded-2xl" />
      </section>
    );
  }

  if (error || !job) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-8 sm:py-10">
        <p className="text-sm text-terracotta">{error ?? 'Job not found.'}</p>
      </section>
    );
  }

  const canApply = isAuthenticated && user?.role === 'designer' && job.status === 'open';
  const salary = formatSalary(job);

  return (
    <section className="mx-auto max-w-3xl px-4 py-8 sm:py-10">
      <Card>
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-eyebrow text-clay">{job.category}</p>
            <h1 className="mt-1 font-display text-3xl text-charcoal">{job.title}</h1>
            <p className="mt-1 text-sm text-stone">{job.companyName ?? 'Independent studio'}</p>
          </div>
          <Badge tone={job.status === 'open' ? 'success' : 'neutral'} className="shrink-0 capitalize">
            {job.status}
          </Badge>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-y border-beige py-3 text-sm text-stone">
          <span className="capitalize">{job.type.replace('-', ' ')}</span>
          {job.experienceLevel && <span className="capitalize">{job.experienceLevel} level</span>}
          {(job.location?.city ?? job.location?.remote) && (
            <span className="flex items-center gap-1">
              <Icon icon={MapPin} size="xs" />
              {job.location?.city ?? 'Remote'}
              {job.location?.city && job.location?.remote ? ' · Remote' : ''}
            </span>
          )}
          {salary && <span className="font-medium text-clay">{salary}</span>}
          {job.deadline && (
            <span className="flex items-center gap-1">
              <Icon icon={Calendar} size="xs" />
              Apply by {new Date(job.deadline).toLocaleDateString()}
            </span>
          )}
        </div>

        {job.requiredSkills.length > 0 && (
          <div className="mt-5">
            <p className="text-eyebrow">Required Skills</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {job.requiredSkills.map((skill, i) => (
                <Badge key={`${skill}-${i}`} tone="gold">
                  {skill}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {job.preferredSkills.length > 0 && (
          <div className="mt-4">
            <p className="text-eyebrow">Preferred Skills</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {job.preferredSkills.map((skill, i) => (
                <Badge key={`${skill}-${i}`}>{skill}</Badge>
              ))}
            </div>
          </div>
        )}

        <div className="mt-5">
          <p className="text-eyebrow">About the Role</p>
          <p className="mt-2 whitespace-pre-line text-base leading-relaxed text-charcoal">{job.description}</p>
        </div>

        <div className="mt-6 flex items-center justify-between border-t border-beige pt-4">
          <EngagementButton
            active={job.bookmarkedByMe}
            count={job.bookmarksCount}
            icon={Bookmark}
            label="Save job"
            onToggle={async () => (await interactionApi.toggleBookmark('job', job.id)).bookmarked}
          />
          {applied ? (
            <span className="animate-scale-in flex items-center gap-1.5 text-sm font-medium text-sage">
              <Icon icon={CheckCircle2} size="sm" />
              Application submitted
            </span>
          ) : (
            canApply && <Button onClick={() => setShowApplyModal(true)}>Apply Now</Button>
          )}
        </div>
      </Card>

      {similarJobs.length > 0 && (
        <div className="mt-10">
          <p className="text-eyebrow">More in {job.category}</p>
          <h2 className="mb-4 mt-1 font-display text-xl text-charcoal">Similar Roles</h2>
          <GridLayout columns={2}>
            {similarJobs.map((similar) => (
              <JobCard key={similar.id} job={similar} />
            ))}
          </GridLayout>
        </div>
      )}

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
