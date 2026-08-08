import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { profileApi } from '@/api/profile.api';
import { portfolioApi } from '@/api/portfolio.api';
import { ProfileHeader } from '@components/profile/ProfileHeader';
import { ProfileDetailsSection } from '@components/profile/ProfileDetailsSection';
import { FeaturedWorkSection } from '@components/profile/FeaturedWorkSection';
import { RecruiterOpenPositionsSection } from '@components/profile/RecruiterOpenPositionsSection';
import { Button } from '@components/ui/Button';
import { Skeleton } from '@design-system/components';
import { ROUTES } from '@constants/routes.constants';
import { getApiErrorMessage } from '@utils/apiError';
import type { OwnerProfile } from '@/types/profile.types';

export function MyProfilePage() {
  const [profile, setProfile] = useState<OwnerProfile | null>(null);
  const [appreciationsCount, setAppreciationsCount] = useState<number | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    profileApi
      .getMyProfile()
      .then((result) => {
        if (isMounted) setProfile(result);
      })
      .catch((err: unknown) => {
        if (isMounted) setError(getApiErrorMessage(err, 'Could not load your profile.'));
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  // "Appreciations" isn't a stored Profile field — it's the sum of likes
  // across the designer's own portfolio, so it's derived here rather than
  // fetched directly. Recruiters have no portfolio to sum, so this is
  // skipped for them (the stat block just stays hidden). Best-effort: any
  // failure here never blocks the rest of the page.
  useEffect(() => {
    if (!profile || profile.role === 'recruiter') return;
    let isMounted = true;
    portfolioApi
      .listMyProjects({ limit: 100 })
      .then((result) => {
        if (isMounted) setAppreciationsCount(result.items.reduce((sum, p) => sum + p.likesCount, 0));
      })
      .catch(() => undefined);
    return () => {
      isMounted = false;
    };
  }, [profile]);

  if (isLoading) {
    return (
      <section className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:py-12">
        <Skeleton className="h-40 w-full rounded-2xl" />
        <Skeleton className="mt-6 h-64 w-full rounded-2xl" />
      </section>
    );
  }

  if (error || !profile) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-terracotta">
        {error ?? 'Profile not found.'}
      </div>
    );
  }

  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:py-12">
      <ProfileHeader
        profile={profile}
        appreciationsCount={appreciationsCount}
        actions={
          <div className="flex gap-2">
            <Link to={ROUTES.PORTFOLIO_MY}>
              <Button variant="secondary">My Portfolio</Button>
            </Link>
            <Link to={ROUTES.PROFILE_EDIT}>
              <Button>Edit Profile</Button>
            </Link>
          </div>
        }
      />
      <div className="mt-8 flex flex-col gap-8">
        <ProfileDetailsSection profile={profile} />
        {profile.role === 'recruiter' ? <RecruiterOpenPositionsSection /> : <FeaturedWorkSection />}
      </div>
    </section>
  );
}
