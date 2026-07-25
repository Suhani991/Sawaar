import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { profileApi } from '@/api/profile.api';
import { searchApi } from '@/api/search.api';
import { useAuth } from '@hooks/useAuth';
import { ProfileHeader } from '@components/profile/ProfileHeader';
import { ProfileDetailsSection } from '@components/profile/ProfileDetailsSection';
import { Button } from '@components/ui/Button';
import { Spinner } from '@components/ui/Spinner';
import { ROUTES } from '@constants/routes.constants';
import { getApiErrorMessage } from '@utils/apiError';
import type { PublicProfile } from '@/types/profile.types';

export function PublicProfilePage() {
  const { username } = useParams<{ username: string }>();
  const { user } = useAuth();
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!username) return;
    let isMounted = true;
    setIsLoading(true);

    profileApi
      .getPublicProfileByUsername(username)
      .then((result) => {
        if (isMounted) setProfile(result);
      })
      .catch((err: unknown) => {
        if (isMounted) setError(getApiErrorMessage(err, 'Profile not found.'));
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [username]);

  // Feeds Analytics' "Recruiter Profile Visits" KPI — skip logging a viewer's own
  // visits to their own profile, same as the backend's own viewsCount guard.
  useEffect(() => {
    if (!profile || !user || profile.userId === user.id) return;
    searchApi.recordView('designer', profile.userId).catch(() => {
      // Best-effort — a failed view-history write shouldn't block the reader.
    });
  }, [profile, user]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner label="Loading profile…" />
      </div>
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
    <section className="mx-auto max-w-5xl px-4 py-10">
      <ProfileHeader
        profile={profile}
        actions={
          <Link to={ROUTES.PORTFOLIO_BY_USERNAME(profile.username)}>
            <Button variant="secondary">View Portfolio</Button>
          </Link>
        }
      />
      <div className="mt-8">
        <ProfileDetailsSection profile={profile} />
      </div>
    </section>
  );
}
