import { Link } from 'react-router-dom';
import { Bookmark, Calendar, MapPin } from 'lucide-react';
import { Badge } from '@components/ui/Badge';
import { Card } from '@components/ui/Card';
import { EngagementButton } from '@components/feed/EngagementButton';
import { Icon } from '@design-system/components';
import { interactionApi } from '@/api/interaction.api';
import { ROUTES } from '@constants/routes.constants';
import type { Job } from '@/types/job.types';

interface JobCardProps {
  job: Job;
  /** Reserved for a genuine signal (the single most-applied-to job on the board) — never an arbitrary flag. */
  featured?: boolean;
}

function formatSalary(job: Job): string | null {
  if (!job.salaryRange?.min) return null;
  const currency = job.salaryRange.currency ?? '';
  return job.salaryRange.max
    ? `${currency} ${job.salaryRange.min.toLocaleString()}–${job.salaryRange.max.toLocaleString()}`
    : `${currency} ${job.salaryRange.min.toLocaleString()}+`;
}

function isUrgent(deadline: string): boolean {
  const daysLeft = (new Date(deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24);
  return daysLeft >= 0 && daysLeft <= 3;
}

export function JobCard({ job, featured }: JobCardProps) {
  const salary = formatSalary(job);

  return (
    <Card className="hover-lift flex flex-col gap-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          {featured && (
            <Badge tone="gold" className="mb-1.5">
              Featured
            </Badge>
          )}
          <Link to={ROUTES.JOB_DETAIL(job.id)} className="block font-display text-lg text-charcoal hover:text-clay">
            {job.title}
          </Link>
          <p className="mt-0.5 text-sm text-stone">{job.companyName ?? 'Independent studio'}</p>
        </div>
        <Badge tone="neutral" className="shrink-0 capitalize">
          {job.type.replace('-', ' ')}
        </Badge>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-stone">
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
            <Badge tone={isUrgent(job.deadline) ? 'danger' : 'neutral'} className="!px-1.5 !py-0.5">
              Apply by {new Date(job.deadline).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
            </Badge>
          </span>
        )}
      </div>

      {job.requiredSkills.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {job.requiredSkills.slice(0, 6).map((skill, i) => (
            <Badge key={`${skill}-${i}`}>{skill}</Badge>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between border-t border-beige/60 pt-3">
        <span className="text-xs text-stone">{job.applicationsCount} applicant(s)</span>
        <EngagementButton
          active={job.bookmarkedByMe}
          count={job.bookmarksCount}
          icon={Bookmark}
          label="Save job"
          onToggle={async () => (await interactionApi.toggleBookmark('job', job.id)).bookmarked}
        />
      </div>
    </Card>
  );
}
