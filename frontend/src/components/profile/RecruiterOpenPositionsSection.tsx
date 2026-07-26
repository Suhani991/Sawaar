import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { jobApi } from '@/api/job.api';
import { JobCard } from '@components/jobs/JobCard';
import { Icon, Skeleton } from '@design-system/components';
import { GridLayout, SectionWrapper } from '@design-system/layouts';
import { ROUTES } from '@constants/routes.constants';
import type { Job } from '@/types/job.types';

const PREVIEW_COUNT = 3;

/**
 * A "Company Profile: Open Positions" preview on the recruiter's own profile
 * — reuses jobApi.listMyJobs (already scoped server-side to the
 * authenticated recruiter) and the existing JobCard. Only shown on
 * MyProfilePage: there's no API to fetch another recruiter's public job
 * list, so it can't honestly appear on PublicProfilePage.
 */
export function RecruiterOpenPositionsSection() {
  const [jobs, setJobs] = useState<Job[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    jobApi
      .listMyJobs({ limit: 20 })
      .then((result) => {
        if (!cancelled) setJobs(result.items.filter((job) => job.status === 'open').slice(0, PREVIEW_COUNT));
      })
      .catch(() => {
        if (!cancelled) setJobs([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (jobs !== null && jobs.length === 0) return null;

  return (
    <SectionWrapper
      title="Open Positions"
      action={
        <Link
          to={ROUTES.JOBS_MY}
          className="inline-flex items-center gap-1 text-sm font-medium text-clay hover:underline"
        >
          Manage Postings <Icon icon={ArrowRight} size="xs" />
        </Link>
      }
    >
      {jobs === null ? (
        <GridLayout columns={2}>
          {Array.from({ length: 2 }).map((_, i) => (
            <Skeleton key={i} className="h-48 w-full rounded-2xl" />
          ))}
        </GridLayout>
      ) : (
        <GridLayout columns={2}>
          {jobs.map((job) => (
            <JobCard key={job.id} job={job} />
          ))}
        </GridLayout>
      )}
    </SectionWrapper>
  );
}
