import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState, Icon, JobCard, Skeleton } from '@design-system/components';
import { SectionWrapper } from '@design-system/layouts';
import { ROUTES } from '@constants/routes.constants';
import type { RecommendedJob } from '@/types/search.types';

interface JobsPreviewSectionProps {
  isLoading: boolean;
  recommendedJobs: RecommendedJob[];
}

function formatLocation(job: RecommendedJob['job']): string | undefined {
  if (!job.location) return job.type.replace('-', ' ');
  const { city, remote } = job.location;
  if (city && remote) return `${city} · Remote`;
  return city ?? (remote ? 'Remote' : undefined);
}

/** A designer's personalized job matches — the same `useDiscovery()` data `DiscoverPage` already shows, capped to a preview. */
export function JobsPreviewSection({ isLoading, recommendedJobs }: JobsPreviewSectionProps) {
  return (
    <SectionWrapper
      eyebrow="For You"
      title="Recent Jobs"
      action={
        <Link
          to={ROUTES.JOB_BOARD}
          className="inline-flex items-center gap-1 text-sm font-medium text-clay hover:underline"
        >
          Browse All Jobs <Icon icon={ArrowRight} size="xs" />
        </Link>
      }
    >
      {isLoading ? (
        <div className="flex flex-col gap-4">
          {Array.from({ length: 2 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full rounded-2xl" />
          ))}
        </div>
      ) : recommendedJobs.length === 0 ? (
        <EmptyState title="No matches yet" description="Complete your portfolio to get personalized job recommendations." />
      ) : (
        <div className="flex flex-col gap-4">
          {recommendedJobs.slice(0, 3).map(({ job }) => (
            <JobCard
              key={job.id}
              href={ROUTES.JOB_DETAIL(job.id)}
              title={job.title}
              company={job.companyName ?? 'Independent studio'}
              location={formatLocation(job)}
              tags={job.requiredSkills.slice(0, 3)}
            />
          ))}
        </div>
      )}
    </SectionWrapper>
  );
}
