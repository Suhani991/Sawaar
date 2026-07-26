import { Link } from 'react-router-dom';
import { Bookmark } from 'lucide-react';
import { Badge } from '@components/ui/Badge';
import { Card } from '@components/ui/Card';
import { EngagementButton } from '@components/feed/EngagementButton';
import { interactionApi } from '@/api/interaction.api';
import { ROUTES } from '@constants/routes.constants';
import type { Job } from '@/types/job.types';

interface JobCardProps {
  job: Job;
}

export function JobCard({ job }: JobCardProps) {
  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <Link to={ROUTES.JOB_DETAIL(job.id)} className="font-display text-lg text-charcoal hover:text-clay">
            {job.title}
          </Link>
          <p className="text-xs text-stone">
            {job.companyName ?? 'Independent studio'} · {job.category}
            {job.location?.city ? ` · ${job.location.city}` : ''}
            {job.location?.remote ? ' · Remote' : ''}
          </p>
        </div>
        <Badge tone="gold" className="capitalize">
          {job.type.replace('-', ' ')}
        </Badge>
      </div>

      {job.requiredSkills.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {job.requiredSkills.slice(0, 6).map((skill) => (
            <Badge key={skill}>{skill}</Badge>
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
